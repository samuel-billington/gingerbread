// Gingerbread Adventure (Master Pass) — physique polie, diorama storybook,
// boutons velours/or sans gloss Web-2.0, HUD minimaliste sans boîte lourde,
// indicateur Grinch contextuel et neige stratifiée en profondeur.

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let DPR = Math.min(window.devicePixelRatio || 1, 2);
function syncCanvasResolution() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const tw = Math.round(VIEW_W * DPR);
  const th = Math.round(VIEW_H * DPR);
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
}
syncCanvasResolution();
addEventListener("resize", syncCanvasResolution);

const SPEED = 300, ACCEL = 2100, FRICTION = 2450;
const ICE_ACCEL = 470, ICE_FRICTION = 155;
const JUMP_VELOCITY = -640, GRAVITY = 1500, MAX_FALL = 900;
const COYOTE_TIME = 0.11, JUMP_BUFFER = 0.12;
const W = 32, H = 56;

const ENDLESS_THEME = LEVELS[1].theme;

let mode = "menu";
let levelIndex = 0;
let level, platforms, goal, spawn, checkpoint, gen;
let won = false, dead = false, camX = 0, camLookX = 0, score = 0;
let coins = [], coinCount = 0, coinTotal = 0, coinFlash = 0, hazards = [];
const bestCoins = JSON.parse(localStorage.getItem("gingerbreadCoins") || "{}");
let best = parseInt(localStorage.getItem("gingerbreadBest") || "0", 10);

let hitstop = 0;
let shakeMag = 0;
let deathTimer = 0;
let fadeAlpha = 0;
let stepTimer = 0;
let menuTime = 0;
let grinchAlertY = 520;

const p = {
  floor: null, x: 0, y: 0, vx: 0, vy: 0,
  onFloor: false, jumpsLeft: 2, coyote: 0, buffer: 0, facing: 1,
  inv: 0, sx: 1, sy: 1, flipAngle: 0, flipping: false,
};

const chaser = { x: 0, y: 0, w: 40, h: 60, speed: 100, vy: 0, onFloor: false, cool: 0, dazed: false, stepTimer: 0 };
const CHASE_BEHIND = 450, CHASE_MAX_GAP = 900;

function addShake(amount) { shakeMag = Math.max(shakeMag, amount); }
function triggerSquash(sx, sy) { p.sx = sx; p.sy = sy; }

function resetChaser(x, y) {
  chaser.x = x - CHASE_BEHIND;
  chaser.y = y - 4;
  chaser.vy = 0;
  chaser.onFloor = false;
  chaser.dazed = false;
  chaser.cool = 0;
}

function resetPlayer(x, y) {
  p.x = x; p.y = y; p.vx = p.vy = 0;
  p.jumpsLeft = 2; p.onFloor = false; p.floor = null;
  p.coyote = 0; p.buffer = 0; p.facing = 1;
  p.sx = 1; p.sy = 1; p.flipAngle = 0; p.flipping = false;
  resetScarf(x + W * 0.5, y + H * 0.5 - 7);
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
  chaser.speed = 100 + i * 15;
  resetChaser(spawn.x, spawn.y);
  camX = 0; camLookX = 70; won = false; dead = false;
  deathTimer = 0; hitstop = 0; shakeMag = 0; fadeAlpha = 0.85;
  grinchAlertY = 460;
  FX.clear();
}

function startEndless() {
  mode = "endless";
  gen = createGenerator({ seed: Math.floor(Math.random() * 100000) + 1, theme: ENDLESS_THEME }, true);
  gen.extend(2500);
  platforms = gen.plats;
  coins = gen.coins; coinCount = 0; coinTotal = 0; hazards = gen.hazards;
  platforms[0].stepped = true;
  level = { name: "Mode infini", seed: 1, theme: ENDLESS_THEME };
  goal = null;
  resetPlayer(100, 543);
  resetChaser(100, 543);
  chaser.speed = 110;
  camX = 0; camLookX = 70; score = 0; dead = false; won = false;
  deathTimer = 0; hitstop = 0; shakeMag = 0; fadeAlpha = 0.85;
  grinchAlertY = 460;
  FX.clear();
}

function triggerDeath(fromFall = false) {
  if (deathTimer > 0 || dead || won) return;
  if (!fromFall && p.inv > 0) return;
  AudioFX.hurt();
  addShake(fromFall ? 7 : 11);
  hitstop = fromFall ? 0.02 : 0.065;
  if (!fromFall) FX.emitCrumbs(p.x + W * 0.5, p.y + H * 0.5);
  if (mode === "adventure") {
    deathTimer = 0.42;
  } else {
    dead = true;
    if (score > best) { best = score; localStorage.setItem("gingerbreadBest", String(best)); }
  }
}

function updateHazards(dt) {
  p.inv = Math.max(0, (p.inv || 0) - dt);
  const pr = { x: p.x + 4, y: p.y + 4, w: W - 8, h: H - 8 };
  for (const h of hazards) {
    if (h.x + h.w < p.x - 600 || h.x > p.x + 900) continue;
    if (h.type === "spike") {
      if (rectHit(pr, { x: h.x + 5, y: h.y + 8, w: h.w - 10, h: h.h - 8 })) triggerDeath(false);
    } else if (h.type === "spring") {
      h.squash = Math.max(0, h.squash - dt);
      if (p.vy >= 0 && rectHit(pr, h)) {
        p.vy = -950;
        p.jumpsLeft = 1;
        p.onFloor = false;
        p.flipping = false;
        p.flipAngle = 0;
        h.squash = 0.22;
        triggerSquash(0.72, 1.38);
        AudioFX.spring();
        FX.emitSpringPop(h.x + h.w * 0.5, h.y);
        addShake(4.5);
      }
    } else if (h.type === "enemy" && h.alive) {
      h.x += h.dir * 60 * dt;
      if (h.x < h.min) { h.x = h.min; h.dir = 1; }
      else if (h.x > h.max) { h.x = h.max; h.dir = -1; }
      if (rectHit(pr, h)) {
        if (p.vy > 0 && p.y + H - h.y < 32) {
          h.alive = false;
          p.vy = -530;
          p.jumpsLeft = 1;
          triggerSquash(1.22, 0.8);
          hitstop = 0.045;
          addShake(5.5);
          AudioFX.stomp(false);
          FX.emitSnowmanBurst(h.x + h.w * 0.5, h.y + h.h * 0.5);
          if (mode === "endless") {
            score += 3;
            FX.addText(h.x + h.w * 0.5, h.y - 12, "+3", "#7affdc");
          } else {
            coinFlash = 0.25;
            FX.addText(h.x + h.w * 0.5, h.y - 12, "BONK !", "#fff2a6");
          }
        } else {
          triggerDeath(false);
        }
      }
    }
  }
}

const rectHit = (a, r) => a.x < r.x + r.w && a.x + a.w > r.x && a.y < r.y + r.h && a.y + a.h > r.y;
const CHASE_AIR_SPEED = 280;

function chaserJump(v = JUMP_VELOCITY) {
  if (chaser.onFloor) {
    chaser.vy = v;
    chaser.onFloor = false;
    FX.emitSnowPuff(chaser.x + chaser.w * 0.5, chaser.y + chaser.h, 5, 70, 55);
  }
}

function relocateChaser() {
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
  c.dazed = p.x + W < c.x;
  const slow = c.dazed ? 0.35 : 1;
  const speed = (c.onFloor ? c.speed : Math.max(c.speed, CHASE_AIR_SPEED)) * slow;
  c.cool -= dt;

  if (c.onFloor) {
    const feet = c.y + c.h;
    const lookX = c.x + c.w + 20 + c.speed * 0.25;
    let ground = false;
    for (const r of platforms) {
      if (lookX >= r.x && lookX <= r.x + r.w && r.y >= feet - 140) { ground = true; break; }
    }
    const dx = p.x - c.x;
    const playerAbove = p.y + H < c.y + c.h - 10;
    if (!ground) chaserJump();
    else if (playerAbove && c.cool <= 0 && dx > -20 && dx < 90) { chaserJump(-430); c.cool = 1.5; }

    c.stepTimer -= dt;
    if (c.stepTimer <= 0 && c.x > camX - 40) {
      FX.emitSnowPuff(c.x + 8, c.y + c.h, 2, 45, 30);
      c.stepTimer = 0.22;
    }
  }

  c.x += speed * dt;
  c.x = Math.max(c.x, p.x - CHASE_MAX_GAP);
  for (const r of platforms) {
    if (rectHit(c, r)) {
      c.x = r.x - c.w;
      if (c.onFloor) chaserJump();
    }
  }

  if (c.x + c.w <= 0) { c.y = 600 - c.h; c.vy = 0; c.onFloor = true; return; }
  const wasAir = !c.onFloor;
  c.vy = Math.min(c.vy + GRAVITY * dt, MAX_FALL);
  c.y += c.vy * dt;
  c.onFloor = false;
  for (const r of platforms) {
    if (rectHit(c, r)) {
      if (c.vy > 0) {
        c.y = r.y - c.h; c.onFloor = true;
        if (wasAir && c.vy > 280 && c.x > camX - 60) FX.emitSnowPuff(c.x + c.w * 0.5, c.y + c.h, 6, 85, 50);
      } else if (c.vy < 0) c.y = r.y + r.h;
      c.vy = 0;
    }
  }
  if (c.y > 1000) relocateChaser();

  if (deathTimer > 0) return;

  if (overlaps(p.x, p.y, c) && p.vy > 0 && p.y + H - c.y < 32) {
    c.x -= 350; c.cool = 1.5;
    p.vy = -500; p.jumpsLeft = 1;
    triggerSquash(1.25, 0.78);
    hitstop = 0.05;
    addShake(6.5);
    AudioFX.stomp(true);
    FX.emitSparkle(c.x + 350 + c.w * 0.5, c.y, "#8ef06e", 14);
    FX.addText(p.x + W * 0.5, p.y - 10, "REPOUSSÉ !", "#95df7b");
    return;
  }

  if (overlaps(p.x, p.y, c)) {
    triggerDeath(false);
  }
}

// --- Entrées ---
const keys = {};
let jumpPressed = false, jumpReleased = false;
let pressed = {};
const isJumpKey = k => k === "Space" || k === "ArrowUp" || k === "KeyW" || k === "Enter";

addEventListener("keydown", e => {
  AudioFX.unlock();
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

function overlaps(x, y, r) {
  return x < r.x + r.w && x + W > r.x && y < r.y + r.h && y + H > r.y;
}
function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function nextLevel() { loadLevel(levelIndex < LEVELS.length - 1 ? levelIndex + 1 : 0); }

function update(dt) {
  const pr = pressed; pressed = {};

  if (pr.KeyM) AudioFX.toggleMute();
  if (fadeAlpha > 0) fadeAlpha = Math.max(0, fadeAlpha - dt * 2.4);
  if (shakeMag > 0.05) shakeMag *= Math.pow(0.001, dt); else shakeMag = 0;

  if (mode === "menu") {
    menuTime += dt;
    camX = menuTime * 14;
    if (pr.Digit1 || pr.Numpad1 || pr.Space || pr.Enter) { AudioFX.click(); loadLevel(0); }
    else if (pr.Digit2 || pr.Numpad2) { AudioFX.click(); startEndless(); }
    jumpPressed = false; jumpReleased = false;
    return;
  }

  if (pr.Escape) { AudioFX.click(); mode = "menu"; camX = 0; return; }
  if (mode === "adventure" && pr.KeyN) { AudioFX.click(); nextLevel(); return; }
  if (pr.KeyR) {
    AudioFX.click();
    if (mode === "adventure") loadLevel(levelIndex);
    else startEndless();
    return;
  }

  FX.update(dt);

  if (won) {
    if (jumpPressed) { AudioFX.click(); nextLevel(); }
    jumpPressed = false; jumpReleased = false;
    return;
  }
  if (dead) {
    if (jumpPressed) { AudioFX.click(); startEndless(); }
    jumpPressed = false; jumpReleased = false;
    return;
  }

  if (hitstop > 0) {
    hitstop = Math.max(0, hitstop - dt);
    return;
  }

  if (deathTimer > 0) {
    deathTimer -= dt;
    if (deathTimer <= 0) {
      loadLevel(levelIndex);
      p.inv = 1.0;
    }
    return;
  }

  p.sx += (1 - p.sx) * Math.min(1, 14 * dt);
  p.sy += (1 - p.sy) * Math.min(1, 14 * dt);

  if (p.flipping) {
    p.flipAngle += dt * Math.PI * 5.2;
    if (p.flipAngle >= Math.PI * 2) {
      p.flipAngle = 0;
      p.flipping = false;
    }
  }

  p.coyote -= dt;
  if (!p.onFloor && p.coyote <= 0 && p.jumpsLeft > 1) p.jumpsLeft = 1;
  if (p.onFloor) { p.coyote = COYOTE_TIME; p.jumpsLeft = 2; }

  p.buffer = jumpPressed ? JUMP_BUFFER : p.buffer - dt;
  jumpPressed = false;

  if (p.buffer > 0) {
    if (p.coyote > 0) {
      p.vy = JUMP_VELOCITY; p.jumpsLeft = 1; p.coyote = 0; p.buffer = 0; p.onFloor = false;
      triggerSquash(0.78, 1.28);
      AudioFX.jump(false);
      FX.emitSnowPuff(p.x + W * 0.5, p.y + H, 7, 90, 60);
    } else if (p.jumpsLeft > 0) {
      p.vy = JUMP_VELOCITY; p.jumpsLeft--; p.buffer = 0;
      p.flipping = true; p.flipAngle = 0;
      triggerSquash(0.82, 1.22);
      AudioFX.jump(true);
      FX.emitDoubleJump(p.x + W * 0.5, p.y + H - 6);
    }
  }
  if (jumpReleased && p.vy < -150) p.vy *= 0.5;
  jumpReleased = false;

  const onIce = p.onFloor && p.floor && p.floor.ice;
  const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  if (dir !== 0) {
    if (p.onFloor && Math.sign(p.vx) === -dir && Math.abs(p.vx) > 160 && Math.random() < 0.45) {
      FX.emitSnowPuff(p.x + W * 0.5, p.y + H, 2, 55, 45, onIce ? "#d8f5ff" : "#ffffff");
    }
    p.facing = dir;
    const target = dir * SPEED;
    const acc = onIce ? ICE_ACCEL : ACCEL;
    p.vx += Math.sign(target - p.vx) * Math.min(acc * dt, Math.abs(target - p.vx));
  } else {
    const fr = onIce ? ICE_FRICTION : FRICTION;
    p.vx -= Math.sign(p.vx) * Math.min(fr * dt, Math.abs(p.vx));
  }
  p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);

  p.x += p.vx * dt;
  for (const r of platforms) {
    if (overlaps(p.x, p.y, r)) {
      if (p.vx > 0) p.x = r.x - W; else if (p.vx < 0) p.x = r.x + r.w;
      p.vx = 0;
    }
  }

  const prevOnFloor = p.onFloor;
  const preLandVy = p.vy;
  p.y += p.vy * dt;
  p.onFloor = false; p.floor = null;
  for (const r of platforms) {
    if (overlaps(p.x, p.y, r)) {
      if (p.vy > 0) {
        p.y = r.y - H; p.onFloor = true; p.floor = r;
        if (mode === "adventure") {
          if (r.ground && r.w >= 300) checkpoint = { x: r.x + 40, y: r.y - H - 1 };
        } else if (!r.stepped) {
          r.stepped = true;
          score++;
        }
        p.vy = 0;
      } else if (p.vy < 0) {
        const leftOverlap = (p.x + W) - r.x;
        const rightOverlap = (r.x + r.w) - p.x;
        if (leftOverlap > 0 && leftOverlap <= 8) p.x = r.x - W - 0.5;
        else if (rightOverlap > 0 && rightOverlap <= 8) p.x = r.x + r.w + 0.5;
        else { p.y = r.y + r.h; p.vy = 0; }
      }
    }
  }

  if (p.onFloor && !prevOnFloor && preLandVy > 140) {
    const k = clampNum(preLandVy / 850, 0.25, 1);
    triggerSquash(1 + 0.28 * k, 1 - 0.24 * k);
    p.flipping = false; p.flipAngle = 0;
    FX.emitSnowPuff(p.x + W * 0.5, p.y + H, Math.round(4 + k * 7), 70 + k * 65, 45 + k * 45, p.floor && p.floor.ice ? "#dcf6ff" : "#ffffff");
    AudioFX.land(preLandVy, !!(p.floor && p.floor.ice));
    if (preLandVy > 720) addShake(3.2);
  }

  if (p.onFloor && Math.abs(p.vx) > 95) {
    stepTimer -= dt;
    if (stepTimer <= 0) {
      stepTimer = 0.22;
      AudioFX.step(!!onIce);
      FX.emitSnowPuff(p.x + W * 0.5 - p.facing * 6, p.y + H, 2, 32, 24, onIce ? "#d6f4ff" : "#f5faff");
    }
  } else {
    stepTimer = 0.08;
  }

  if (p.x < 0) { p.x = 0; p.vx = 0; }

  // Écharpe Verlet souple (suit aussi la rotation pendant le salto)
  const neckLocalX = -p.facing * 6;
  const neckLocalY = -6;
  const rot = p.flipAngle ? p.flipAngle * p.facing : 0;
  const rotX = neckLocalX * Math.cos(rot) - neckLocalY * Math.sin(rot);
  const rotY = neckLocalX * Math.sin(rot) + neckLocalY * Math.cos(rot);
  updateScarf(dt, p.x + W * 0.5 + rotX, p.y + H * 0.5 + rotY, p.facing, p.vx, p.vy);

  for (const c of coins) {
    if (c.taken) continue;
    const nx = clampNum(c.x, p.x, p.x + W), ny = clampNum(c.y, p.y, p.y + H);
    if ((c.x - nx) ** 2 + (c.y - ny) ** 2 < 18 * 18) {
      c.taken = true;
      coinCount += c.v;
      coinFlash = 0.3;
      const isDia = c.v >= 5;
      AudioFX.coin(isDia);
      FX.emitSparkle(c.x, c.y, isDia ? "#78e6ff" : "#ffd859", isDia ? 18 : 9);
      if (isDia) FX.addText(c.x, c.y - 12, "+5 ★", "#8cf0ff");
      else if (mode === "endless") FX.addText(c.x, c.y - 10, "+2", "#ffd859");
      if (mode === "endless") score += 2 * c.v;
    }
  }
  coinFlash = Math.max(0, coinFlash - dt);

  updateHazards(dt);
  updateChaser(dt);

  // Position verticale douce de l'alerte Grinch (évite toujours de chevaucher le joueur près du bord gauche !)
  const playerNearLeft = (p.x - camX) < 230;
  const targetAlertY = playerNearLeft
    ? clampNum(p.y - 68, 150, 460)
    : clampNum(p.y + H * 0.5, 160, 540);
  grinchAlertY += (targetAlertY - grinchAlertY) * Math.min(1, 6 * dt);

  if (mode === "adventure") {
    if (p.x > level.endX - W) { p.x = level.endX - W; p.vx = 0; }
    if (p.y > 960) triggerDeath(true);
    if (!won && overlaps(p.x, p.y, goal)) {
      won = true;
      AudioFX.win();
      FX.emitVictoryConfetti(goal.x + goal.w * 0.5, goal.y + 40);
      if (coinCount > (bestCoins[levelIndex] || 0)) {
        bestCoins[levelIndex] = coinCount;
        localStorage.setItem("gingerbreadCoins", JSON.stringify(bestCoins));
      }
    }
    const targetLook = p.facing * 85;
    camLookX += (targetLook - camLookX) * Math.min(1, 3.2 * dt);
    const tCam = clampNum(p.x + W * 0.5 + camLookX - VIEW_W * 0.5, 0, Math.max(0, level.endX - VIEW_W));
    camX += (tCam - camX) * Math.min(1, 7.5 * dt);
  } else {
    gen.extend(p.x + 2500);
    if (platforms.length > 80 && platforms[0].x + platforms[0].w < camX - 600) {
      platforms.shift();
      for (let i = coins.length - 1; i >= 0; i--) if (coins[i].x < camX - 800) coins.splice(i, 1);
      for (let i = hazards.length - 1; i >= 0; i--) if (hazards[i].x < camX - 800) hazards.splice(i, 1);
    }
    if (p.y > 960) triggerDeath(true);
    const tCam = Math.max(0, p.x - 380);
    camX += (tCam - camX) * Math.min(1, 7.5 * dt);
  }
}

// --- Boutons & Layout storybook (aucun bouton ne coupe la rive des chalets !) ---
const mainButtons = [
  { x: 405, y: 234, w: 470, h: 58, primary: true, label: `Aventure  ·  ${LEVELS.length} niveaux`, action: () => { AudioFX.click(); loadLevel(0); } },
  { x: 405, y: 304, w: 470, h: 52, primary: false, label: "Mode infini  ·  Meilleur score", action: () => { AudioFX.click(); startEndless(); } },
];
// Bandeau sélecteur de niveaux positionné proprement AU-DESSUS de la rive (y = 388..444) pour laisser tout le village & lac respirer !
const levelButtons = LEVELS.map((lv, i) => ({
  x: 274 + i * 74, y: 392, w: 64, h: 52, idx: i,
  label: String(i + 1), name: lv.name,
  action: () => { AudioFX.click(); loadLevel(i); },
}));
const menuBtn = { x: VIEW_W - 114, y: 18, w: 94, h: 36 };
const muteBtn = { x: VIEW_W - 162, y: 18, w: 40, h: 36 };
const modalBtn = { x: VIEW_W * 0.5 - 170, y: 458, w: 340, h: 54 };

let mouse = { x: -1, y: -1 };
const hit = (b, m) => m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h;

function canvasPos(e) {
  const b = canvas.getBoundingClientRect();
  return { x: (e.clientX - b.left) * VIEW_W / b.width, y: (e.clientY - b.top) * VIEW_H / b.height };
}

canvas.addEventListener("mousemove", e => {
  mouse = canvasPos(e);
  let hover = false;
  if (mode === "menu") {
    hover = mainButtons.some(b => hit(b, mouse)) || levelButtons.some(b => hit(b, mouse)) || hit(muteBtn, mouse);
  } else {
    hover = hit(menuBtn, mouse) || hit(muteBtn, mouse) || ((won || dead) && hit(modalBtn, mouse));
  }
  canvas.style.cursor = hover ? "pointer" : "default";
});

canvas.addEventListener("mousedown", e => {
  AudioFX.unlock();
  const m = canvasPos(e);
  if (hit(muteBtn, m)) { AudioFX.toggleMute(); return; }
  if (mode === "menu") {
    for (const b of mainButtons) if (hit(b, m)) { b.action(); return; }
    for (const b of levelButtons) if (hit(b, m)) { b.action(); return; }
  } else if (hit(menuBtn, m)) {
    AudioFX.click(); mode = "menu"; camX = 0;
  } else if (won || dead) {
    jumpPressed = true;
  }
});

// --- Helpers UI storybook mat/velours (fini le plastique brillant Web-2.0 !) ---
function drawStorybookPanel(x, y, w, h, r, bg = "rgba(10, 18, 38, 0.72)", border = "rgba(255, 224, 156, 0.34)") {
  ctx.save();
  ctx.fillStyle = "rgba(3, 6, 16, 0.36)";
  rrect(x, y + 3, w, h, r); ctx.fill();
  ctx.fillStyle = bg;
  rrect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
}

function drawStorybookButton(b, hov, labelSize) {
  ctx.save();
  if (hov) {
    ctx.translate(b.x + b.w * 0.5, b.y + b.h * 0.5);
    ctx.scale(1.018, 1.025);
    ctx.translate(-(b.x + b.w * 0.5), -(b.y + b.h * 0.5));
  }
  // Ombre douce portée
  ctx.fillStyle = "rgba(4, 8, 20, 0.45)";
  rrect(b.x, b.y + 4, b.w, b.h, 13); ctx.fill();

  // Velours satiné chaleureux (aucun bandeau de brillance plastique horizontal !)
  const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (b.primary) {
    bg.addColorStop(0, hov ? "#d92b3b" : "#be202f");
    bg.addColorStop(1, hov ? "#9c1522" : "#80101b");
  } else {
    bg.addColorStop(0, hov ? "rgba(32, 54, 96, 0.92)" : "rgba(16, 28, 58, 0.84)");
    bg.addColorStop(1, hov ? "rgba(18, 34, 68, 0.94)" : "rgba(10, 18, 40, 0.88)");
  }
  ctx.fillStyle = bg;
  rrect(b.x, b.y, b.w, b.h, 13); ctx.fill();

  // Bordure dorée extérieure + filet intérieur cousu (style livre de contes !)
  ctx.strokeStyle = hov ? "#ffe699" : (b.primary ? "rgba(255, 224, 152, 0.72)" : "rgba(215, 230, 255, 0.34)");
  ctx.lineWidth = hov ? 2.0 : 1.5;
  ctx.stroke();

  ctx.strokeStyle = b.primary ? "rgba(255, 232, 175, 0.25)" : "rgba(255, 255, 255, 0.10)";
  ctx.lineWidth = 1;
  rrect(b.x + 4, b.y + 4, b.w - 8, b.h - 8, 10); ctx.stroke();

  ctx.fillStyle = "#fff9ec";
  ctx.font = `bold ${labelSize}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5 + labelSize * 0.33);
  ctx.restore();
}

function drawMuteButton() {
  const hov = hit(muteBtn, mouse);
  drawStorybookPanel(
    muteBtn.x, muteBtn.y, muteBtn.w, muteBtn.h, 10,
    hov ? "rgba(195, 34, 48, 0.88)" : "rgba(12, 22, 46, 0.64)",
    hov ? "#ffe599" : "rgba(255, 226, 165, 0.32)"
  );
  const cx = muteBtn.x + muteBtn.w * 0.5;
  const cy = muteBtn.y + muteBtn.h * 0.5;
  ctx.save();
  ctx.fillStyle = "#fff9ec"; ctx.strokeStyle = "#fff9ec"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 3); ctx.lineTo(cx - 3.5, cy - 3);
  ctx.lineTo(cx + 2, cy - 7.5); ctx.lineTo(cx + 2, cy + 7.5);
  ctx.lineTo(cx - 3.5, cy + 3); ctx.lineTo(cx - 8, cy + 3);
  ctx.closePath(); ctx.fill();
  if (AudioFX.isMuted()) {
    ctx.strokeStyle = "#ff858f";
    ctx.beginPath(); ctx.moveTo(cx + 5, cy - 4); ctx.lineTo(cx + 11, cy + 4); ctx.moveTo(cx + 11, cy - 4); ctx.lineTo(cx + 5, cy + 4); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(cx + 3, cy, 4.2, -0.7, 0.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 3, cy, 7.6, -0.7, 0.7); ctx.stroke();
  }
  ctx.restore();
}

function drawMenuDiorama(dt) {
  const t = performance.now() / 1000;
  drawBackground(ENDLESS_THEME, dt);

  // Scène narrative au premier plan : colline enneigée sculptée rapprochant le Grinch & le héros autour du lampadaire !
  ctx.save();
  const hillG = ctx.createLinearGradient(0, 588, 0, VIEW_H);
  hillG.addColorStop(0, "#f5faff");
  hillG.addColorStop(0.28, "#cfe0f5");
  hillG.addColorStop(1, "#6c8ab5");
  ctx.fillStyle = hillG;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, 622);
  ctx.quadraticCurveTo(280, 582, 620, 616);
  ctx.quadraticCurveTo(960, 650, VIEW_W, 594);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath(); ctx.fill();

  // Lampadaire chaleureux éclairant réellement la neige & le héros
  drawProp(3, 938, 624, 0.5, 4);
  drawProp(1, 1006, 620, 0.1, 2);

  // Le Grinch qui s'avance malicieusement derrière un beau sapin asymétrique à gauche !
  drawGrinchAt(336, 580, { facing: 1, runPhase: t * 2.2, onFloor: true, targetX: 830, targetY: 590, hatLag: Math.sin(t * 2.5) * 1.5, scale: 1.08 });
  drawSpruce(284, 628, 174, 1, "#134729", "#f4f9ff", "#98b8d6", "#3d2514", Math.sin(t * 1.1) * 0.012, 1);
  // Petit sapin d'encadrement à l'extrême gauche
  drawSpruce(88, 646, 152, 2, "#103b22", "#e8f2fc", "#8aa9c9", "#331f10", Math.sin(t * 0.9 + 2) * 0.012, 1);

  // Notre héros en pain d'épices sur la crête enneigée, jetant un œil malicieux vers la gauche !
  const hop = Math.max(0, Math.sin(t * 2.4)) > 0.92 ? -Math.sin((Math.sin(t * 2.4) - 0.92) / 0.08 * Math.PI) * 16 : 0;
  const shG = ctx.createRadialGradient(845, 626, 2, 845, 626, 22);
  shG.addColorStop(0, "rgba(22, 42, 78, 0.36)"); shG.addColorStop(1, "rgba(22, 42, 78, 0)");
  ctx.fillStyle = shG;
  ctx.beginPath(); ctx.ellipse(845, 626, 22 * (1 + hop * 0.01), 5, 0, 0, Math.PI * 2); ctx.fill();
  drawGingerbreadAt(845, 594 + hop, {
    facing: -1, vx: 0, vy: hop < 0 ? -150 : 0, onFloor: hop === 0,
    walkPhase: 0, sx: 1, sy: 1, celebrating: hop < -2, useWorldScarf: false,
  });
  ctx.restore();

  drawSnow(dt, ENDLESS_THEME);
  drawVignette(ENDLESS_THEME);

  // ---- Emblème artisanal "Gingerbread Adventure" ----
  ctx.save();
  ctx.textAlign = "center";
  const tg = ctx.createRadialGradient(VIEW_W * 0.5, 118, 20, VIEW_W * 0.5, 118, 320);
  tg.addColorStop(0, "rgba(255, 205, 115, 0.22)"); tg.addColorStop(1, "rgba(255, 205, 115, 0)");
  ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(VIEW_W * 0.5, 118, 320, 0, Math.PI * 2); ctx.fill();

  ctx.font = "900 68px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "rgba(18, 8, 4, 0.72)";
  ctx.fillText("Gingerbread Adventure", VIEW_W * 0.5, 134);
  ctx.strokeStyle = "#5c2708"; ctx.lineWidth = 7.5; ctx.lineJoin = "round";
  ctx.strokeText("Gingerbread Adventure", VIEW_W * 0.5, 128);
  const titleGrad = ctx.createLinearGradient(0, 74, 0, 136);
  titleGrad.addColorStop(0, "#fffdf5");
  titleGrad.addColorStop(0.32, "#ffefc2");
  titleGrad.addColorStop(0.68, "#ebac4d");
  titleGrad.addColorStop(1, "#bd6d22");
  ctx.fillStyle = titleGrad;
  ctx.fillText("Gingerbread Adventure", VIEW_W * 0.5, 128);

  // Petit brin de houx artisanal au centre du filet sous le titre
  ctx.strokeStyle = "rgba(255, 224, 150, 0.48)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(452, 162); ctx.lineTo(548, 162); ctx.moveTo(732, 162); ctx.lineTo(828, 162); ctx.stroke();
  // Feuilles de houx & baies rouges aux extrémités du sous-titre
  for (const hx of [558, 722]) {
    ctx.fillStyle = "#269e4a";
    ctx.beginPath(); ctx.ellipse(hx - 4, 162, 5, 2.4, -0.4, 0, Math.PI * 2); ctx.ellipse(hx + 4, 162, 5, 2.4, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e62633";
    ctx.beginPath(); ctx.arc(hx, 162, 2.3, 0, Math.PI * 2); ctx.fill();
  }

  ctx.font = "italic 600 22px Georgia, serif";
  ctx.fillStyle = "#ffe8b0";
  ctx.fillText("Fuis le Grinch !", VIEW_W * 0.5, 169);

  // ---- Boutons principaux velours/or ----
  for (const b of mainButtons) drawStorybookButton(b, hit(b, mouse), b.primary ? 24 : 21);

  // ---- Bandeau unifié du sélecteur de niveaux (clairement AU-DESSUS du village et du lac !) ----
  let hoveredLevel = null;
  for (const b of levelButtons) if (hit(b, mouse)) hoveredLevel = b;

  drawStorybookPanel(254, 368, 772, 92, 16, "rgba(10, 18, 40, 0.72)", "rgba(255, 224, 154, 0.34)");
  ctx.fillStyle = hoveredLevel ? "#ffe599" : "rgba(235, 244, 255, 0.88)";
  ctx.font = "600 15.5px Georgia, serif";
  ctx.fillText(
    hoveredLevel ? `Niveau ${hoveredLevel.idx + 1}  —  ${hoveredLevel.name}` : "Choisis un niveau :",
    VIEW_W * 0.5, 386
  );

  for (const b of levelButtons) {
    const hov = hoveredLevel === b;
    const rec = bestCoins[b.idx] || 0;
    drawStorybookPanel(
      b.x, b.y, b.w, b.h, 10,
      hov ? "rgba(205, 34, 48, 0.94)" : "rgba(16, 30, 62, 0.78)",
      hov ? "#ffe599" : (rec > 0 ? "rgba(255, 214, 92, 0.58)" : "rgba(255, 255, 255, 0.20)")
    );
    ctx.fillStyle = "#fff9ec";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(b.label, b.x + b.w * 0.5, b.y + 30);
    if (rec > 0) {
      ctx.fillStyle = "#ffd65c";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText(`★ ${rec}`, b.x + b.w * 0.5, b.y + 46);
    }
  }

  // Badge record discret intégré sous le ruban (laisse tout le village et le lac visibles !)
  drawStorybookPanel(VIEW_W * 0.5 - 118, 468, 236, 32, 16, "rgba(10, 18, 40, 0.68)", "rgba(255, 214, 92, 0.42)");
  ctx.fillStyle = "#ffd866";
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillText(`★  Record infini : ${best}`, VIEW_W * 0.5, 489);

  // Commandes ancrées proprement dans la neige en bas
  drawStorybookPanel(VIEW_W * 0.5 - 355, 668, 710, 32, 16, "rgba(8, 16, 36, 0.74)", "rgba(255, 230, 175, 0.22)");
  ctx.fillStyle = "rgba(242, 248, 255, 0.92)";
  ctx.font = "14.5px system-ui, -apple-system, sans-serif";
  ctx.fillText("Flèches / A-D : bouger   ·   Espace : sauter (x2)   ·   R : recommencer   ·   M : son   ·   Échap : menu", VIEW_W * 0.5, 689);
  ctx.restore();

  drawMuteButton();
}

// Alerte Grinch contextuelle ancrée près de la hauteur verticale du joueur !
function drawGrinchAlert() {
  if (chaser.x + chaser.w >= camX) return;
  const distM = Math.max(1, Math.round((p.x - chaser.x) / 50));
  const urgency = clampNum(1 - distM / 14, 0, 1);
  const pulse = 0.78 + 0.22 * Math.sin(performance.now() * (0.008 + urgency * 0.014));
  const bw = 178, bh = 42;
  const bx = 18, by = Math.round(grinchAlertY - bh * 0.5);

  ctx.save();
  drawStorybookPanel(
    bx, by, bw, bh, 21,
    `rgba(${Math.round(135 + urgency * 80)}, 18, 28, ${0.84 * pulse})`,
    `rgba(255, 206, 138, ${0.62 + urgency * 0.34})`
  );
  const gx = bx + 26, gy = by + 22;
  ctx.fillStyle = "#66c24a"; ctx.strokeStyle = "#1b4514"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(gx, gy, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#d92534";
  ctx.beginPath(); ctx.moveTo(gx - 8.5, gy - 6.5); ctx.quadraticCurveTo(gx, gy - 18, gx + 9.5, gy - 8.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillRect(gx - 9.5, gy - 9, 19, 3);
  ctx.fillStyle = "#ffec4f";
  ctx.beginPath(); ctx.arc(gx - 3.6, gy - 1, 2.8, 0, Math.PI * 2); ctx.arc(gx + 3.6, gy - 1, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.fillRect(gx - 4.3, gy - 3, 1.3, 3.8); ctx.fillRect(gx + 3.0, gy - 3, 1.3, 3.8);
  ctx.strokeStyle = "#142e10"; ctx.lineWidth = 1.7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(gx - 6.5, gy - 4.8); ctx.lineTo(gx - 1.4, gy - 2.8); ctx.moveTo(gx + 6.5, gy - 4.8); ctx.lineTo(gx + 1.4, gy - 2.8); ctx.stroke();

  ctx.fillStyle = "#fff9ec";
  ctx.textAlign = "left";
  ctx.font = "bold 15.5px system-ui, sans-serif";
  ctx.fillText(`◀  Grinch  ${distM} m`, bx + 46, by + 27);
  ctx.restore();
}

// HUD minimaliste & aérien (fini la boîte de débogage wireframe !)
function drawHUD() {
  ctx.save();
  // Douce vignette locale haut-gauche pour garantir une lisibilité parfaite sans cadre lourd
  const hudGrad = ctx.createRadialGradient(140, 48, 20, 180, 55, 340);
  hudGrad.addColorStop(0, "rgba(6, 12, 28, 0.56)");
  hudGrad.addColorStop(1, "rgba(6, 12, 28, 0)");
  ctx.fillStyle = hudGrad;
  ctx.fillRect(0, 0, 520, 160);

  ctx.textAlign = "left";
  ctx.shadowColor = "rgba(4, 8, 20, 0.85)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;

  if (mode === "adventure") {
    ctx.fillStyle = "#fff9ec";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(`${levelIndex + 1}/${LEVELS.length} · ${level.name}`, 24, 38);

    // Ruban de progression large & clair avec marqueurs Grinch (vert), Joueur (or/rouge) & Étoile d'arrivée
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const endDist = Math.max(1, level.endX - 200);
    const progP = clampNum(p.x / endDist, 0, 1);
    const progG = clampNum(chaser.x / endDist, 0, 1);
    const px = 24, py = 50, pw = 340, ph = 8;
    ctx.fillStyle = "rgba(255, 255, 255, 0.20)";
    rrect(px, py, pw, ph, 4); ctx.fill();
    const pg = ctx.createLinearGradient(px, py, px + pw, py);
    pg.addColorStop(0, "#e8921a"); pg.addColorStop(1, "#ffe57f");
    ctx.fillStyle = pg;
    rrect(px, py, Math.max(8, pw * progP), ph, 4); ctx.fill();

    // Mini étoile d'arrivée au bout du ruban
    ctx.fillStyle = "#ffe57f";
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("★", px + pw + 11, py + 9);

    // Marqueur Grinch (vert) uniquement s'il est dans le niveau et séparé du joueur
    if (chaser.x > 0 && (progP - progG) > 0.025) {
      ctx.fillStyle = "#66c24a"; ctx.strokeStyle = "#13300d"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(px + pw * progG, py + ph * 0.5, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Marqueur Joueur (biscuit & cerclage blanc)
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px + pw * progP, py + ph * 0.5, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d92534"; ctx.beginPath(); ctx.arc(px + pw * progP, py + ph * 0.5, 3.2, 0, Math.PI * 2); ctx.fill();

    // Compteur de pièces
    const flashScale = coinFlash > 0 ? 1 + (coinFlash / 0.3) * 0.18 : 1;
    ctx.save(); ctx.translate(35, 82); ctx.scale(flashScale, flashScale); drawCoinIcon(0, 0, 10); ctx.restore();
    ctx.textAlign = "left";
    ctx.shadowColor = "rgba(4, 8, 20, 0.85)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 1;
    ctx.fillStyle = coinFlash > 0 ? "#ffffff" : "#ffd866";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText(`${coinCount} / ${coinTotal}`, 53, 89);
  } else {
    ctx.fillStyle = "#fff9ec";
    ctx.font = "bold 24px Georgia, serif";
    ctx.fillText(`Score : ${score}`, 24, 42);
    ctx.fillStyle = "#ffd866";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText(`★ Record : ${best}`, 24, 65);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    drawCoinIcon(34, 89, 9);
    ctx.shadowColor = "rgba(4, 8, 20, 0.85)"; ctx.shadowBlur = 6;
    ctx.fillStyle = coinFlash > 0 ? "#ffffff" : "#ffd866";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText(`${coinCount}`, 50, 95);
  }
  ctx.restore();

  drawMuteButton();
  const hovMenu = hit(menuBtn, mouse);
  drawStorybookPanel(
    menuBtn.x, menuBtn.y, menuBtn.w, menuBtn.h, 10,
    hovMenu ? "rgba(195, 34, 48, 0.90)" : "rgba(12, 22, 46, 0.64)",
    hovMenu ? "#ffe599" : "rgba(255, 226, 165, 0.32)"
  );
  ctx.fillStyle = "#fff9ec"; ctx.textAlign = "center"; ctx.font = "bold 15.5px Georgia, serif";
  ctx.fillText("Menu", menuBtn.x + menuBtn.w * 0.5, menuBtn.y + 24);

  drawGrinchAlert();
}

function drawEndModal() {
  ctx.save();
  ctx.fillStyle = "rgba(4, 8, 22, 0.64)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const cw = 640, ch = 330;
  const cx = (VIEW_W - cw) * 0.5, cy = (VIEW_H - ch) * 0.5;
  drawStorybookPanel(cx, cy, cw, ch, 22, "rgba(12, 20, 44, 0.92)", won ? "rgba(255, 218, 110, 0.78)" : "rgba(255, 118, 128, 0.68)");
  ctx.strokeStyle = "rgba(255, 232, 175, 0.16)"; ctx.lineWidth = 1;
  rrect(cx + 8, cy + 8, cw - 16, ch - 16, 16); ctx.stroke();

  ctx.textAlign = "center";
  if (won) {
    const last = levelIndex === LEVELS.length - 1;
    const allCoins = coinCount >= coinTotal && coinTotal > 0;
    ctx.fillStyle = "#ffe58f"; ctx.font = "bold 44px Georgia, serif";
    ctx.fillText(last ? "Joyeux Noël !" : "Niveau terminé !", VIEW_W * 0.5, cy + 84);
    ctx.fillStyle = "#fff9ec"; ctx.font = "italic 22px Georgia, serif";
    ctx.fillText(last ? "Tu as échappé au Grinch jusqu'au sommet !" : level.name, VIEW_W * 0.5, cy + 122);
    ctx.fillStyle = "#ffd65c"; ctx.font = "bold 25px system-ui, sans-serif";
    ctx.fillText(
      `★  Pièces : ${coinCount} / ${coinTotal}` + (allCoins ? "  —  PARFAIT !" : `   (record : ${bestCoins[levelIndex] || 0})`),
      VIEW_W * 0.5, cy + 186
    );
  } else {
    ctx.fillStyle = "#ff8a94"; ctx.font = "bold 48px Georgia, serif";
    ctx.fillText("Fin de course !", VIEW_W * 0.5, cy + 86);
    ctx.fillStyle = "#fff9ec"; ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText(`Score : ${score}   ·   Pièces : ${coinCount}`, VIEW_W * 0.5, cy + 148);
    ctx.fillStyle = "#ffd65c"; ctx.font = "bold 21px Georgia, serif";
    ctx.fillText(score >= best && score > 0 ? "✦ Nouveau record ! ✦" : `Record : ${best}`, VIEW_W * 0.5, cy + 194);
  }

  const label = won
    ? (levelIndex === LEVELS.length - 1 ? "Rejouer depuis le début" : "Niveau suivant  (Espace)")
    : "Rejouer  (Espace)";
  drawStorybookButton({ ...modalBtn, primary: true, label }, hit(modalBtn, mouse), 20);
  ctx.restore();
}

function draw(dt) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  if (mode === "menu") {
    drawMenuDiorama(dt);
    return;
  }

  drawBackground(level.theme, dt);

  // Neige lointaine & moyenne DERRIÈRE les plateformes (ne passe jamais sur la coupe souterraine du sol !)
  updateWeather(dt, level.theme);
  drawWeatherLayer(level.theme, false);

  const sx = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
  const sy = shakeMag > 0.1 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

  ctx.save();
  ctx.translate(-Math.round(camX) + sx, sy);
  for (const r of platforms) {
    if (r.x + r.w < camX - 40 || r.x > camX + VIEW_W + 40) continue;
    drawPlatform(r);
  }
  drawHazards(hazards);
  drawCoins(coins);
  if (mode === "adventure" && goal) drawGoalTree(goal);
  drawChaser();
  drawPlayer();
  FX.drawWorld();
  ctx.restore();

  // Uniquement quelques flocons bokeh très doux devant tout le décor
  drawWeatherLayer(level.theme, true);
  drawVignette(level.theme);

  if (fadeAlpha > 0.01) {
    ctx.fillStyle = `rgba(6, 10, 22, ${fadeAlpha})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  drawHUD();
  if (won || dead) drawEndModal();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  update(dt);
  draw(dt);
  requestAnimationFrame(loop);
}

function loadFromHash() {
  const n = parseInt(location.hash.slice(1), 10);
  if (n >= 1 && n <= LEVELS.length) loadLevel(n - 1);
  else if (location.hash === "" || location.hash === "#") { mode = "menu"; camX = 0; }
}
addEventListener("hashchange", loadFromHash);
loadFromHash();
requestAnimationFrame(loop);
