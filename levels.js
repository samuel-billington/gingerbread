// Définition des niveaux + générateur.
// Chaque niveau est une simple description (longueur, difficulté, couleurs).
// buildLevel() génère les plateformes à partir d'une graine : le niveau est
// toujours le même pour une graine donnée, et toujours franchissable
// (écarts <= gapMax, montées <= 110 px, alors qu'un saut simple monte de ~137 px).
//
// Pour ajouter un niveau : ajoute simplement un objet dans LEVELS.

const LEVELS = [
  { name: "La cuisine de Mamie", seed: 1, iceProb: 0, hazard: 0.15, length: 3500, gapMax: 110, groundProb: 0.55,
    theme: { sky: ["#3a2a35", "#7a4a3a"], ground: "#c98a4b", top: "#fff3d6", candy: ["#e62633", "#f5f5f5"] } },
  { name: "Le village enneigé", seed: 2, iceProb: 0.15, hazard: 0.25, length: 4500, gapMax: 130, groundProb: 0.45,
    theme: { sky: ["#142046", "#3f5c9a"], ground: "#e8eefc", top: "#ffffff", candy: ["#e62633", "#33b359"] } },
  { name: "La forêt de sapins", seed: 3, iceProb: 0.15, hazard: 0.3, length: 5500, gapMax: 140, groundProb: 0.4,
    theme: { sky: ["#0b2a22", "#2f6b4f"], ground: "#2a5a3c", top: "#f2fff6", candy: ["#33b359", "#ffd24a"] } },
  { name: "L'atelier du Père Noël", seed: 4, iceProb: 0.1, hazard: 0.35, length: 6500, gapMax: 150, groundProb: 0.35,
    theme: { sky: ["#3b0f14", "#a83232"], ground: "#6b3a1e", top: "#ffd24a", candy: ["#ffd24a", "#33b359"] } },
  { name: "La montagne de glace", seed: 5, iceProb: 0.5, hazard: 0.4, length: 7500, gapMax: 160, groundProb: 0.3,
    theme: { sky: ["#0a1a3a", "#5aa0d8"], ground: "#a8d8f0", top: "#ffffff", candy: ["#ffffff", "#7ec8ff"] } },
  { name: "La patinoire", seed: 7, iceProb: 0.7, hazard: 0.45, length: 8000, gapMax: 165, groundProb: 0.3,
    theme: { sky: ["#08243a", "#2a7fa8"], ground: "#bfefff", top: "#ffffff", candy: ["#7ec8ff", "#ffffff"] } },
  { name: "Le château de pain d'épices", seed: 8, iceProb: 0.1, hazard: 0.5, length: 8500, gapMax: 165, groundProb: 0.3,
    theme: { sky: ["#2b1810", "#8a5a2e"], ground: "#a8662e", top: "#fff3d6", candy: ["#e62633", "#ffd24a"] } },
  { name: "Les nuages de neige", seed: 9, iceProb: 0.3, hazard: 0.45, length: 9000, gapMax: 170, groundProb: 0.15,
    theme: { sky: ["#1b2a6b", "#a9c4f5"], ground: "#ffffff", top: "#dfe8ff", candy: ["#ffffff", "#ffd24a"] } },
  { name: "Le pôle Nord", seed: 11, iceProb: 0.4, hazard: 0.55, length: 10000, gapMax: 175, groundProb: 0.2,
    theme: { sky: ["#02030d", "#1a4a5a"], ground: "#d9ecff", top: "#7fffd4", candy: ["#7fffd4", "#e62633"] } },
  { name: "L'ascension du grand sapin", seed: 6, iceProb: 0.3, hazard: 0.6, length: 11000, gapMax: 175, groundProb: 0.25,
    theme: { sky: ["#05071a", "#3a1a5a"], ground: "#1f6b3a", top: "#ffffff", candy: ["#e62633", "#ffd24a"] } },
];

const hash01 = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Générateur incrémental : peut produire des plateformes à l'infini (mode infini)
// ou jusqu'à une longueur donnée (aventure).
// - Bifurcations : parfois deux chemins (en bas : sol solide ; en haut : sucres d'orge
//   avec plus de pièces) qui se rejoignent à la fin.
// - Pièces : posées en lignes/arcs sur les plateformes (et un diamant sur les chemins du haut).
function createGenerator(def, ramp) {
  const rnd = mulberry32(def.seed * 9973);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const plats = [], coins = [], hazards = [];
  const GROUND_LO = 400, GROUND_HI = 600, FLOAT_LO = 250, FLOAT_HI = 540;
  const MAX_UP = 110, MAX_DOWN = 130;
  const th = def.theme;
  const iceProb = ramp ? 0.25 : (def.iceProb || 0);
  const hazardProb = ramp ? 0.4 : (def.hazard ?? 0.3);
  const forkProb = ramp ? 0.2 : (def.forkProb ?? 0.15);
  const st = { x: 0, y: 600 };

  const addCoin = (x, y, v = 1) => coins.push({ x, y, v, taken: false });
  const coinRow = (x0, x1, y, n, arc) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5;
      addCoin(x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * arc);
    }
  };
  const addGround = (x, y, w, rich) => {
    plats.push({ x, y, w, h: 720 - y + 200, ground: true, c: th.ground, top: th.top,
      ice: x > 700 && hash01(x * 0.01 + def.seed * 3.7) < iceProb }); // jamais de glace au départ
    if (x > 0 && w >= 300 && hash01(x * 0.017 + def.seed) < (rich ? 0.9 : 0.65)) {
      const n = 3 + Math.floor(hash01(x * 0.031) * 4);
      const start = x + 50 + hash01(x * 0.05) * Math.max(0, w - 100 - n * 40);
      coinRow(start, start + (n - 1) * 40, y - 34, n, hash01(x * 0.07) < 0.5 ? 30 : 0);
    }
    // Dangers et bonus inspirés de Mario / Geometry Dash (jamais près des bords : on peut toujours atterrir)
    if (!rich && x > 700 && w >= 300 && hash01(x * 0.023 + def.seed * 1.3) < hazardProb) {
      const kind = Math.floor(hash01(x * 0.041 + def.seed) * 3);
      const lo = x + 110, hi = x + w - 110;
      if (kind === 0) {            // pics de glace (comme les piques de Geometry Dash)
        const n = w >= 500 ? 3 : 2, ww = 26 * n;
        if (hi - lo > ww) hazards.push({ type: "spike", x: lo + hash01(x * 0.09) * (hi - lo - ww), y: y - 26, w: ww, h: 26 });
      } else if (kind === 1) {     // ressort-cadeau : grand bond vers les pièces en hauteur
        const sx = lo + hash01(x * 0.09) * (hi - lo - 34);
        hazards.push({ type: "spring", x: sx, y: y - 16, w: 34, h: 16, squash: 0 });
        addCoin(sx + 17, y - 190); addCoin(sx + 17, y - 235); addCoin(sx + 17, y - 280);
      } else {                     // bonhomme de neige qui patrouille (on lui saute dessus, comme un Goomba)
        hazards.push({ type: "enemy", x: lo, min: x + 50, max: x + w - 50 - 34, y: y - 44, w: 34, h: 44, dir: 1, alive: true });
      }
    }
  };
  const addFloat = (x, y, w, i, rich) => {
    plats.push({ x, y, w, h: 24, ground: false, c: th.candy[i % 2], top: null, fork: !!rich });
    if (rich || hash01(x * 0.011 + def.seed) < 0.6) {
      const n = rich ? 4 : 2 + Math.floor(hash01(x * 0.03) * 2);
      const start = x + w / 2 - (n - 1) * 18;
      coinRow(start, start + (n - 1) * 36, y - 32, n, 0);
    }
  };

  addGround(0, st.y, 700);
  st.x = 700;

  function step() {
    // En mode infini, la difficulté monte avec la distance
    const gapMax = ramp ? Math.min(175, 100 + st.x / 60) : def.gapMax;
    const groundProb = ramp ? Math.max(0.2, 0.5 - st.x / 40000) : def.groundProb;
    const gap = () => 60 + rnd() * (gapMax - 60);
    const dy = () => -MAX_UP + rnd() * (MAX_UP + MAX_DOWN);

    if (st.x > 1200 && rnd() < forkProb) {
      // ----- bifurcation : bas = sol continu ; haut = sucres d'orge avec plus de pièces -----
      const sx = st.x, sy = st.y;
      const yLow = clamp(sy + rnd() * 100, GROUND_LO, GROUND_HI);
      const lowX = sx + gap(), L = 800 + rnd() * 500;
      addGround(lowX, yLow, L, false);
      let uy = clamp(sy - MAX_UP, FLOAT_LO, FLOAT_HI);
      let ux = sx + 60 + rnd() * (gapMax - 60) * 0.7;
      let w = 140 + rnd() * 80, i = 0;
      addFloat(ux, uy, w, i++, true);
      let gem = false;
      while (true) {
        const nx = ux + w + 60 + rnd() * (gapMax - 60) * 0.85;
        if (nx + 120 > lowX + L - 220) break;
        uy = clamp(uy - 60 + rnd() * 120, FLOAT_LO, Math.min(yLow - 110, FLOAT_HI));
        ux = nx; w = 120 + rnd() * 100;
        addFloat(ux, uy, w, i++, true);
        if (!gem && i >= 3) { addCoin(ux + w / 2, uy - 62, 5); gem = true; } // diamant
      }
      st.x = lowX + L; st.y = yLow;
    } else if (rnd() < groundProb) {
      st.x += gap();
      st.y = clamp(st.y + dy(), GROUND_LO, GROUND_HI);
      const w = 300 + rnd() * 400;
      addGround(st.x, st.y, w, false);
      st.x += w;
    } else {
      const n = 2 + Math.floor(rnd() * 4);
      for (let i = 0; i < n; i++) {
        st.x += gap();
        st.y = clamp(st.y + dy(), FLOAT_LO, FLOAT_HI);
        const w = 100 + rnd() * 100;
        addFloat(st.x, st.y, w, i, false);
        st.x += w;
      }
    }
  }

  return {
    plats, coins, hazards, st,
    extend(toX) { while (st.x < toX) step(); },
    finish() { // grande plateforme finale avec le sapin
      st.x += 100;
      st.y = clamp(st.y + 40, GROUND_LO, GROUND_HI);
      addGround(st.x, st.y, 700, true);
      return { endX: st.x + 700, y: st.y, x: st.x };
    },
  };
}

function buildLevel(def) {
  const gen = createGenerator(def, false);
  gen.extend(def.length);
  const f = gen.finish();
  const goal = { x: f.endX - 220, y: f.y - 120, w: 80, h: 120 };
  const coinTotal = gen.coins.reduce((a, c) => a + c.v, 0);
  return { name: def.name, theme: def.theme, platforms: gen.plats, coins: gen.coins, hazards: gen.hazards, coinTotal, goal, endX: f.endX, spawn: { x: 100, y: 543 } };
}
