// Définition des niveaux, palettes atmosphériques par biome, et générateur déterministe.
// Chaque biome dispose désormais de sa propre silhouette montagneuse, de sa hiérarchie
// valeur/contraste fond-avant-plan et de son matériau de terrain sur mesure.

const LEVELS = [
  {
    name: "La cuisine de Mamie", seed: 1, iceProb: 0, hazard: 0.15, length: 3500, gapMax: 110, groundProb: 0.55,
    theme: {
      biome: "kitchen",
      sky: ["#241215", "#522820", "#8c4427"],
      mist: "rgba(255, 178, 110, 0.16)",
      moon: { x: 1030, y: 125, r: 34, color: "#fff2d0", glow: "rgba(255, 200, 120, 0.42)" },
      water: null,
      aurora: null,
      mountains: { seed: 1.1, farLight: "#693b2d", farShadow: "#3d1f1a", midLight: "#532b20", midShadow: "#2d1511", snow: "rgba(255,228,195,0.45)" },
      forest: { far: "#3b1e18", farSnow: "#c9a388", mid: "#2d1511", midSnow: "#d9b79c", near: "#1d0d0a", nearSnow: "#e8cbb0" },
      ground: "#b97336", groundDark: "#5e2e0f", groundMat: "cookie",
      top: "#fff6e0", topShadow: "#d4b48c",
      candy: ["#d92534", "#f8f4ee"],
      ambient: "kitchenMotes",
      snowDensity: 0.45,
      vignette: "rgba(24, 9, 4, 0.42)",
    },
  },
  {
    name: "Le village enneigé", seed: 2, iceProb: 0.15, hazard: 0.25, length: 4500, gapMax: 130, groundProb: 0.45,
    theme: {
      biome: "village",
      sky: ["#081126", "#172d59", "#3c5e94"],
      mist: "rgba(135, 178, 228, 0.22)",
      moon: { x: 1010, y: 116, r: 38, color: "#fff9e6", glow: "rgba(210, 228, 255, 0.46)" },
      water: { y: 512, top: "#152b52", bottom: "#09152e", shimmer: "#ffe9bc", reflectAlpha: 0.56 },
      aurora: null,
      mountains: { seed: 2.3, sharp: 1.65, farLight: "#46689c", farShadow: "#20365e", midLight: "#2e4b7a", midShadow: "#152645", snow: "rgba(228,240,255,0.68)" },
      forest: { far: "#1b3357", farSnow: "#7c9bbf", mid: "#132645", midSnow: "#9dbad9", near: "#0c1930", nearSnow: "#bed4ec" },
      ground: "#65748c", groundDark: "#283347", groundMat: "snowEarth",
      top: "#f6faff", topShadow: "#b2c8e3",
      candy: ["#d92534", "#27994c"],
      ambient: "snow",
      snowDensity: 1.0,
      vignette: "rgba(5, 11, 26, 0.38)",
    },
  },
  {
    name: "La forêt de sapins", seed: 3, iceProb: 0.15, hazard: 0.3, length: 5500, gapMax: 140, groundProb: 0.4,
    theme: {
      biome: "forest",
      sky: ["#051516", "#0f332f", "#26594c"],
      mist: "rgba(95, 175, 155, 0.22)",
      moon: { x: 965, y: 112, r: 34, color: "#f2fff7", glow: "rgba(160, 235, 210, 0.38)" },
      water: null,
      aurora: null,
      mountains: { seed: 4.9, sharp: 1.25, farLight: "#224e45", farShadow: "#112c27", midLight: "#183d36", midShadow: "#0b201c", snow: "rgba(182,225,212,0.52)" },
      // Neige de forêt atmosphérique adoucie pour laisser éclater les plateformes sucrées au premier plan !
      forest: { far: "#112e28", farSnow: "#588278", mid: "#0c221e", midSnow: "#79a399", near: "#081714", nearSnow: "#9bc2b8" },
      ground: "#3b5743", groundDark: "#17271c", groundMat: "pineEarth",
      top: "#f2fff8", topShadow: "#a4c7b4",
      candy: ["#2ca352", "#f5c542"],
      ambient: "snow",
      snowDensity: 0.9,
      vignette: "rgba(3, 16, 13, 0.42)",
    },
  },
  {
    name: "L'atelier du Père Noël", seed: 4, iceProb: 0.1, hazard: 0.35, length: 6500, gapMax: 150, groundProb: 0.35,
    theme: {
      biome: "workshop",
      sky: ["#24080d", "#52151a", "#8a2b22"],
      mist: "rgba(255, 196, 120, 0.16)",
      moon: { x: 1050, y: 120, r: 30, color: "#fff1c7", glow: "rgba(255, 198, 96, 0.45)" },
      water: null,
      aurora: null,
      mountains: { seed: 6.1, farLight: "#782b27", farShadow: "#421414", midLight: "#5c201b", midShadow: "#2e0d0d", snow: "rgba(255,222,175,0.4)" },
      forest: { far: "#4a1b17", farSnow: "#c99b78", mid: "#36120f", midSnow: "#deb692", near: "#240b09", nearSnow: "#f0ccaa" },
      // Sol d'atelier intérieur : bois ciré chaleureux + guirlande dorée (ZÉRO neige en intérieur !)
      ground: "#784222", groundDark: "#36180a", groundMat: "timber",
      top: "#c98542", topShadow: "#693514",
      candy: ["#f5c542", "#2ca352"],
      ambient: "workshopSparkles",
      snowDensity: 0.55,
      vignette: "rgba(26, 5, 5, 0.44)",
    },
  },
  {
    name: "La montagne de glace", seed: 5, iceProb: 0.5, hazard: 0.4, length: 7500, gapMax: 160, groundProb: 0.3,
    theme: {
      biome: "glacier",
      sky: ["#061329", "#173d6e", "#5496c7"],
      mist: "rgba(170, 218, 250, 0.28)",
      moon: { x: 1040, y: 112, r: 36, color: "#f5fbff", glow: "rgba(175, 225, 255, 0.48)" },
      water: { y: 516, top: "#1e4f82", bottom: "#0c2545", shimmer: "#d8f2ff", reflectAlpha: 0.58 },
      aurora: { colors: ["rgba(95, 238, 255, 0.24)", "rgba(130, 190, 255, 0.16)"] },
      mountains: { seed: 9.4, sharp: 2.1, farLight: "#74b3dc", farShadow: "#264e7a", midLight: "#4c89b8", midShadow: "#19375c", snow: "rgba(240,250,255,0.84)" },
      forest: { far: "#244d73", farSnow: "#9cc5e3", mid: "#183959", midSnow: "#badaf0", near: "#102842", nearSnow: "#d6ecfa" },
      ground: "#68a8cf", groundDark: "#1d456b", groundMat: "ice",
      top: "#f7fcff", topShadow: "#9ccbe8",
      candy: ["#ffffff", "#5ab8ff"],
      ambient: "diamondDust",
      snowDensity: 1.0,
      vignette: "rgba(5, 16, 36, 0.36)",
    },
  },
  {
    name: "La patinoire", seed: 7, iceProb: 0.7, hazard: 0.45, length: 8000, gapMax: 165, groundProb: 0.3,
    theme: {
      biome: "rink",
      sky: ["#07182c", "#144266", "#3d87ad"],
      mist: "rgba(155, 218, 242, 0.24)",
      moon: { x: 980, y: 115, r: 35, color: "#fffbe8", glow: "rgba(195, 235, 255, 0.46)" },
      water: { y: 504, top: "#194d75", bottom: "#09213b", shimmer: "#ffe4a8", reflectAlpha: 0.62 },
      aurora: null,
      mountains: { seed: 13.2, sharp: 1.5, farLight: "#4683a6", farShadow: "#183e5c", midLight: "#2e6485", midShadow: "#112c42", snow: "rgba(232,248,255,0.78)" },
      forest: { far: "#18425c", farSnow: "#92bfd6", mid: "#103045", midSnow: "#b2d8eb", near: "#0a2030", nearSnow: "#d4eefc" },
      ground: "#78c0db", groundDark: "#1e4d6e", groundMat: "ice",
      top: "#f7fdff", topShadow: "#96cde6",
      candy: ["#5ab8ff", "#ffffff"],
      ambient: "diamondDust",
      snowDensity: 0.85,
      vignette: "rgba(4, 16, 30, 0.36)",
    },
  },
  {
    name: "Le château de pain d'épices", seed: 8, iceProb: 0.1, hazard: 0.5, length: 8500, gapMax: 165, groundProb: 0.3,
    theme: {
      biome: "castle",
      // Ciel prune-crépuscule féerique pour faire chanter le château doré & le héros pain d'épices (fini le marron sur marron !)
      sky: ["#120c24", "#361e4a", "#78405c"],
      mist: "rgba(205, 145, 178, 0.22)",
      moon: { x: 1020, y: 116, r: 38, color: "#fff5da", glow: "rgba(255, 212, 155, 0.48)" },
      water: null,
      aurora: null,
      mountains: { seed: 17.6, sharp: 1.75, farLight: "#694169", farShadow: "#321c3b", midLight: "#4f2e52", midShadow: "#24122c", snow: "rgba(248,225,240,0.62)" },
      forest: { far: "#301d3b", farSnow: "#a689ab", mid: "#24142e", midSnow: "#c4a7c4", near: "#190d21", nearSnow: "#dec6dc" },
      ground: "#a8612b", groundDark: "#52270b", groundMat: "cookie",
      top: "#fff6e3", topShadow: "#d4b38c",
      candy: ["#d92534", "#f5c542"],
      ambient: "sparkles",
      snowDensity: 0.75,
      vignette: "rgba(18, 8, 28, 0.40)",
    },
  },
  {
    name: "Les nuages de neige", seed: 9, iceProb: 0.3, hazard: 0.45, length: 9000, gapMax: 170, groundProb: 0.15,
    theme: {
      biome: "clouds",
      // Crépuscule indigo profond pour que les plateformes nuages blanches ressortent avec 100 % de lisibilité !
      sky: ["#11173d", "#2c3a7a", "#6e65a3"],
      mist: "rgba(175, 168, 224, 0.26)",
      moon: { x: 1030, y: 116, r: 40, color: "#fff8eb", glow: "rgba(255, 224, 215, 0.52)" },
      water: null,
      aurora: null,
      mountains: { seed: 21.8, sharp: 1.6, farLight: "#6567a3", farShadow: "#313466", midLight: "#4c4f8a", midShadow: "#252854", snow: "rgba(238,232,255,0.72)" },
      forest: { far: "#3e4278", farSnow: "#b6b5de", mid: "#2e3261", midSnow: "#d0cff0", near: "#21244a", nearSnow: "#e8e7ff" },
      ground: "#d2dcf5", groundDark: "#7989ba", groundMat: "cloud",
      top: "#ffffff", topShadow: "#b4c3e6",
      candy: ["#e84855", "#f5c542"],
      ambient: "snow",
      snowDensity: 0.9,
      vignette: "rgba(14, 14, 42, 0.34)",
    },
  },
  {
    name: "Le pôle Nord", seed: 11, iceProb: 0.4, hazard: 0.55, length: 10000, gapMax: 175, groundProb: 0.2,
    theme: {
      biome: "northpole",
      sky: ["#020612", "#081c2e", "#154657"],
      mist: "rgba(95, 215, 200, 0.18)",
      moon: { x: 1060, y: 114, r: 32, color: "#ebfffc", glow: "rgba(125, 250, 222, 0.40)" },
      water: { y: 512, top: "#0b2f3f", bottom: "#04111c", shimmer: "#78ffdc", reflectAlpha: 0.64 },
      aurora: { colors: ["rgba(56, 245, 180, 0.48)", "rgba(74, 195, 255, 0.34)", "rgba(155, 105, 255, 0.26)"] },
      mountains: { seed: 27.5, sharp: 2.3, farLight: "#25606e", farShadow: "#0c2636", midLight: "#194757", midShadow: "#071924", snow: "rgba(195,248,240,0.78)" },
      forest: { far: "#0d2d38", farSnow: "#6aa8a6", mid: "#081f28", midSnow: "#88c4c0", near: "#05141a", nearSnow: "#a9ded9" },
      ground: "#6da9c7", groundDark: "#153d54", groundMat: "ice",
      top: "#e6fff9", topShadow: "#7ec4ba",
      candy: ["#4be8be", "#d92534"],
      ambient: "diamondDust",
      snowDensity: 1.05,
      vignette: "rgba(2, 9, 16, 0.42)",
    },
  },
  {
    name: "L'ascension du grand sapin", seed: 6, iceProb: 0.3, hazard: 0.6, length: 11000, gapMax: 175, groundProb: 0.25,
    theme: {
      biome: "tree",
      sky: ["#06061a", "#1c1342", "#452466"],
      mist: "rgba(165, 128, 218, 0.20)",
      moon: { x: 1020, y: 114, r: 38, color: "#fff7db", glow: "rgba(255, 222, 145, 0.50)" },
      water: { y: 518, top: "#201645", bottom: "#0b0820", shimmer: "#ffe49c", reflectAlpha: 0.52 },
      aurora: { colors: ["rgba(85, 232, 190, 0.30)", "rgba(165, 115, 255, 0.34)", "rgba(255, 210, 118, 0.22)"] },
      mountains: { seed: 33.1, sharp: 1.9, farLight: "#4b3575", farShadow: "#1e133b", midLight: "#352459", midShadow: "#140c2b", snow: "rgba(232,224,255,0.72)" },
      forest: { far: "#16302b", farSnow: "#8e96bd", mid: "#0f2420", midSnow: "#acb4d9", near: "#091715", nearSnow: "#ccd3f0" },
      // Terrain d'écorce et de branches du Grand Sapin ornées de guirlandes lumineuses !
      ground: "#47301e", groundDark: "#1c1108", groundMat: "grandTree",
      top: "#f6f8ff", topShadow: "#a9b5d6",
      candy: ["#d92534", "#f5c542"],
      ambient: "sparkles",
      snowDensity: 0.95,
      vignette: "rgba(7, 4, 20, 0.44)",
    },
  },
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

  const addCoin = (x, y, v = 1) => coins.push({ x, y, v, taken: false, pop: 0 });
  const coinRow = (x0, x1, y, n, arc) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5;
      addCoin(x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * arc);
    }
  };
  const addGround = (x, y, w, rich) => {
    plats.push({
      x, y, w, h: 720 - y + 220, ground: true, seed: def.seed,
      c: th.ground, dark: th.groundDark || "#222", mat: th.groundMat || "snowEarth",
      top: th.top, topShadow: th.topShadow || "#b9cde3",
      ice: x > 700 && hash01(x * 0.01 + def.seed * 3.7) < iceProb,
    });
    if (x > 0 && w >= 300 && hash01(x * 0.017 + def.seed) < (rich ? 0.9 : 0.65)) {
      const n = 3 + Math.floor(hash01(x * 0.031) * 4);
      const start = x + 50 + hash01(x * 0.05) * Math.max(0, w - 100 - n * 40);
      coinRow(start, start + (n - 1) * 40, y - 34, n, hash01(x * 0.07) < 0.5 ? 30 : 0);
    }
    if (!rich && x > 700 && w >= 300 && hash01(x * 0.023 + def.seed * 1.3) < hazardProb) {
      const kind = Math.floor(hash01(x * 0.041 + def.seed) * 3);
      const lo = x + 110, hi = x + w - 110;
      if (kind === 0) {
        const n = w >= 500 ? 3 : 2, ww = 26 * n;
        if (hi - lo > ww) hazards.push({ type: "spike", x: lo + hash01(x * 0.09) * (hi - lo - ww), y: y - 26, w: ww, h: 26 });
      } else if (kind === 1) {
        const sx = lo + hash01(x * 0.09) * (hi - lo - 34);
        hazards.push({ type: "spring", x: sx, y: y - 16, w: 34, h: 16, squash: 0 });
        addCoin(sx + 17, y - 190); addCoin(sx + 17, y - 235); addCoin(sx + 17, y - 280);
      } else {
        hazards.push({ type: "enemy", x: lo, min: x + 50, max: x + w - 50 - 34, y: y - 44, w: 34, h: 44, dir: 1, alive: true, phase: hash01(x) * 6.28 });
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
    const gapMax = ramp ? Math.min(175, 100 + st.x / 60) : def.gapMax;
    const groundProb = ramp ? Math.max(0.2, 0.5 - st.x / 40000) : def.groundProb;
    const gap = () => 60 + rnd() * (gapMax - 60);
    const dy = () => -MAX_UP + rnd() * (MAX_UP + MAX_DOWN);

    if (st.x > 1200 && rnd() < forkProb) {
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
        if (!gem && i >= 3) { addCoin(ux + w / 2, uy - 62, 5); gem = true; }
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
    finish() {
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
  return {
    name: def.name, seed: def.seed, theme: def.theme,
    platforms: gen.plats, coins: gen.coins, hazards: gen.hazards,
    coinTotal, goal, endX: f.endX, spawn: { x: 100, y: 543 },
  };
}
