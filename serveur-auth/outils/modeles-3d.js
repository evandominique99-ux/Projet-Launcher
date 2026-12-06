// Modèles 3D des cosmétiques (chapeaux, masques, objets de dos) : de vrais volumes en cubes, avec
// du relief, et pas seulement un dessin sur le calque du skin.
//
// Format (cosmetiques/modeles/<id>.json), lu par le site, le launcher et le futur mod en jeu :
//   { "parties": [ { "os": "tete" | "corps", "pivot": [x, y, z], "rot": [incline, roulis],
//                    "cubes": [[x1, y1, z1, x2, y2, z2, "#rrggbb"], …] } ] }
// En pixels du skin, dans le repère de l'os :
//   tete  : x de -4 (droite du joueur) à 4, y de 0 (le cou) à 8 (le dessus), z de -4 (nuque) à 4 (visage)
//   corps : x de -4 à 4, y de 0 (la taille) à 12 (les épaules), z de -2 (le dos) à 2 (la poitrine)
// « rot » (radians, facultatif) tourne la partie autour de « pivot » : incline autour de l'axe x
// (le bas part vers l'arrière), roulis autour de l'axe z (le bas part vers l'extérieur), comme les
// élytres. Les cubes ne se chevauchent pas : ce sont des voxels du même rouge fusionnés en boîtes.
"use strict";

/** Un nuage de voxels colorés (cube de 1 px en (x, y, z), entiers). */
class Voxels {
  /** `filtre` (facultatif) : rgb → rgb, la couleur d'un style (Or, Givre…) appliquée à chaque voxel. */
  constructor(filtre = null) {
    this.m = new Map();
    this.filtre = filtre;
  }
  mettre(x, y, z, c) {
    if (!c) return;
    // les nuances très proches (le grain des dessins) sont regroupées : moins de cubes, même allure
    let rgb = typeof c === "string" ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c;
    if (this.filtre) rgb = this.filtre(rgb);
    const q = rgb.map((k) => Math.min(255, Math.round(k / 20) * 20));
    this.m.set(`${x},${y},${z}`, "#" + q.map((k) => k.toString(16).padStart(2, "0")).join(""));
  }
  a(x, y, z) {
    return this.m.has(`${x},${y},${z}`);
  }
  couleur(x, y, z) {
    return this.m.get(`${x},${y},${z}`);
  }
  /** Une boîte pleine, de (x1, y1, z1) inclus à (x2, y2, z2) exclus. */
  boite(x1, y1, z1, x2, y2, z2, c) {
    for (let x = x1; x < x2; x++) for (let y = y1; y < y2; y++) for (let z = z1; z < z2; z++) this.mettre(x, y, z, typeof c === "function" ? c(x, y, z) : c);
  }
  /** Un trait épais dans le plan (x, y), de (x1, y1) à (x2, y2), entre z1 et z2. */
  trait(x1, y1, x2, y2, z1, z2, epais, c) {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2) + 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const cx = x1 + (x2 - x1) * t;
      const cy = y1 + (y2 - y1) * t;
      for (let x = Math.floor(cx - epais); x <= Math.ceil(cx + epais); x++)
        for (let y = Math.floor(cy - epais); y <= Math.ceil(cy + epais); y++)
          if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= epais) for (let z = z1; z < z2; z++) this.mettre(x, y, z, typeof c === "function" ? c(t, x, y, z) : c);
    }
  }
  /** Un disque dans le plan (x, y), centre (cx, cy), rayon r, entre z1 et z2 ; c(d, x, y) → couleur. */
  disque(cx, cy, r, z1, z2, c) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= r) for (let z = z1; z < z2; z++) this.mettre(x, y, z, typeof c === "function" ? c(d, x, y) : c);
      }
  }
  /** Un anneau horizontal (plan x, z) à la hauteur y : un carré arrondi de demi-côté r, épaisseur e. */
  bord(y, r, e, c, h = 1) {
    for (let x = -r; x < r; x++)
      for (let z = -r; z < r; z++) {
        const d = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5));
        const coin = Math.abs(x + 0.5) > r - 1 && Math.abs(z + 0.5) > r - 1;
        if (d > r - e && !coin) for (let k = 0; k < h; k++) this.mettre(x, y + k, z, typeof c === "function" ? c(x, z) : c);
      }
  }
  /** Un disque horizontal (plan x, z) à la hauteur y, rayon r (rond, pas carré). */
  rond(y, r, c, h = 1, cx = 0, cz = 0, trou = 0) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
        const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
        if (d <= r && d >= trou) for (let k = 0; k < h; k++) this.mettre(x, y + k, z, typeof c === "function" ? c(x, z, d) : c);
      }
  }
  /** Objet de dos : rien ne doit dépasser au-dessus de la tête, ni passer dans la tête. Si l'objet monte plus haut que
   *  `plafond` (y du dernier voxel), il descend d'autant ; les bretelles (devant, z ≥ 2) et ce qui
   *  passe sur les épaules (y = 12) restent à leur place. */
  plafonner(plafond = 15) {
    const fixe = (x, y, z) => z >= 2 || (y === 12 && z >= -2 && x >= -4 && x <= 3);
    // et rien dans la tête : ce qui passe dans son volume (x de -5 à 4, z de -5 à 4, calque compris)
    // redescend sous le cou (y ≤ 11)
    let haut = -Infinity;
    let hautTete = -Infinity;
    for (const k of this.m.keys()) {
      const [x, y, z] = k.split(",").map(Number);
      if (fixe(x, y, z)) continue;
      haut = Math.max(haut, y);
      if (x >= -5 && x <= 4 && z >= -5 && z <= 4) hautTete = Math.max(hautTete, y);
    }
    const dy = Math.min(0, plafond - haut, 11 - hautTete);
    if (!dy || !Number.isFinite(dy)) return this;
    const avant = this.m;
    this.m = new Map();
    for (const [k, c] of avant) {
      const [x, y, z] = k.split(",").map(Number);
      if (fixe(x, y, z)) this.m.set(k, c);
    }
    for (const [k, c] of avant) {
      const [x, y, z] = k.split(",").map(Number);
      if (!fixe(x, y, z)) this.m.set(`${x},${y + dy},${z}`, c);
    }
    return this;
  }
  enlever(x1, y1, z1, x2, y2, z2) {
    for (let x = x1; x < x2; x++) for (let y = y1; y < y2; y++) for (let z = z1; z < z2; z++) this.m.delete(`${x},${y},${z}`);
  }

  /** Les voxels fusionnés en boîtes de même couleur : par rangées en x, puis en y, puis en z. */
  cubes() {
    const parCouleur = new Map();
    for (const [k, c] of this.m) {
      if (!parCouleur.has(c)) parCouleur.set(c, []);
      parCouleur.get(c).push(k.split(",").map(Number));
    }
    const sortie = [];
    for (const [c, pts] of parCouleur) {
      // rangées en x
      const ens = new Set(pts.map((p) => p.join(",")));
      pts.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
      const rangees = [];
      const vu = new Set();
      for (const [x, y, z] of pts) {
        if (vu.has(`${x},${y},${z}`)) continue;
        let x2 = x;
        while (ens.has(`${x2 + 1},${y},${z}`) && !vu.has(`${x2 + 1},${y},${z}`)) x2++;
        for (let i = x; i <= x2; i++) vu.add(`${i},${y},${z}`);
        rangees.push([x, y, z, x2 + 1, y + 1, z + 1]);
      }
      // même rangée sur plusieurs y, puis sur plusieurs z
      const fusion = (liste, axe) => {
        const cle = (b) => (axe === 1 ? `${b[0]},${b[3]},${b[2]},${b[5]}` : `${b[0]},${b[3]},${b[1]},${b[4]}`);
        const groupes = new Map();
        for (const b of liste) {
          const k = cle(b);
          if (!groupes.has(k)) groupes.set(k, []);
          groupes.get(k).push(b);
        }
        const res = [];
        for (const g of groupes.values()) {
          g.sort((a, b) => a[axe] - b[axe]);
          let cur = g[0].slice();
          for (let i = 1; i < g.length; i++) {
            if (g[i][axe] === cur[axe + 3]) cur[axe + 3] = g[i][axe + 3];
            else {
              res.push(cur);
              cur = g[i].slice();
            }
          }
          res.push(cur);
        }
        return res;
      };
      for (const b of fusion(fusion(rangees, 1), 2)) sortie.push([...b, c]);
    }
    return sortie;
  }
}

// ───────────────────────── Ce qui est dessiné sur le skin, mis en relief ─────────────────────────

const FACES_TETE = {
  devant: (u, v) => [-4 + u, 7 - v, 4],
  arriere: (u, v) => [3 - u, 7 - v, -5],
  droite: (u, v) => [-5, 7 - v, -4 + u],
  gauche: (u, v) => [4, 7 - v, 3 - u],
  dessus: (u, v) => [-4 + u, 8, -4 + v],
  dessous: (u, v) => [-4 + u, -1, 3 - v],
};

/** Le dessin d'un chapeau ou d'un masque en coque d'un pixel autour de la tête, coins compris. */
function coqueTete(vx, dessin, faces = Object.keys(FACES_TETE)) {
  for (const f of faces) for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) vx.mettre(...FACES_TETE[f](u, v), dessin(f, u, v));
  boucherAretes(vx, [-5, 4], [-1, 8], [-5, 4]);
}

/** Bouche les arêtes d'une coque : un voxel vide sur une arête, entre deux voxels pleins, est rempli. */
function boucherAretes(vx, [x0, x1], [y0, y1], [z0, z1]) {
  const ajouts = [];
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++)
      for (let z = z0; z <= z1; z++) {
        const bords = (x === x0 || x === x1) + (y === y0 || y === y1) + (z === z0 || z === z1);
        if (bords < 2 || vx.a(x, y, z)) continue;
        const voisins = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([a, b, c]) => vx.couleur(x + a, y + b, z + c)).filter(Boolean);
        if (voisins.length >= 2) ajouts.push([x, y, z, voisins[0]]);
      }
  for (const [x, y, z, c] of ajouts) vx.mettre(x, y, z, c);
}

const FACES_CORPS = {
  devant: [8, 12, (u, v) => [-4 + u, 11 - v, 2]],
  droite: [4, 12, (u, v) => [-5, 11 - v, -2 + u]],
  gauche: [4, 12, (u, v) => [4, 11 - v, 1 - u]],
  dessus: [8, 4, (u, v) => [-4 + u, 12, -2 + v]],
};

/** Un objet de dos : le dessin du dos tiré vers l'arrière sur `profondeur` pixels (à `ecart` du
 *  dos), et le reste (bretelles, sangles) en relief d'un pixel sur la poitrine, les côtés, les épaules. */
function reliefDos(vx, dos, { profondeur = 2, ecart = 0, autour = true } = {}) {
  for (let v = 0; v < 12; v++)
    for (let u = 0; u < 8; u++) {
      const c = dos("arriere", u, v);
      if (c) for (let k = 0; k < profondeur; k++) vx.mettre(3 - u, 11 - v, -3 - ecart - k, c);
    }
  if (autour)
    for (const [f, [l, h, pos]] of Object.entries(FACES_CORPS)) for (let v = 0; v < h; v++) for (let u = 0; u < l; u++) vx.mettre(...pos(u, v), dos(f, u, v));
}

/** Seulement les sangles (devant, côtés, épaules) d'un objet de dos, sans son dessin du dos. */
const sangles = (vx, dos) => {
  for (const [f, [l, h, pos]] of Object.entries(FACES_CORPS)) for (let v = 0; v < h; v++) for (let u = 0; u < l; u++) vx.mettre(...pos(u, v), dos(f, u, v));
};

/** Une aile en relief (1 px d'épaisseur) à partir du dessin des élytres (10 × 20) : l'aile part de
 *  l'épaule (x = 0 contre le dos) vers l'extérieur ; `sens` 1 à gauche du joueur, -1 à droite. */
function aile(dessin, sens, filtre) {
  const vx = new Voxels(filtre);
  for (let v = 0; v < 20; v++)
    for (let u = 0; u < 10; u++) {
      const c = dessin(u, v);
      if (!c) continue;
      const x = sens > 0 ? 9 - u : -(10 - u);
      vx.mettre(x, 13 - v, -4, c);
      // un peu d'épaisseur au bord d'attaque (le haut de l'aile)
      if (!dessin(u, v - 1) && v < 19) vx.mettre(x, 13 - v, -5, c);
    }
  return vx;
}

// ───────────────────────── Le relief propre à chaque cosmétique ─────────────────────────

const OR = "#E8B738";
const BLANC = "#F5F5F5";
const NOIR = "#161618";

/** Chapeaux : en plus de la coque (le dessin du skin), les volumes qui dépassent. */
const CHAPEAUX = {
  bonnet: (vx) => vx.boite(-1, 9, -1, 1, 11, 1, BLANC),
  casquette: (vx) => vx.boite(-4, 7, 5, 4, 8, 9, "#1A3F86"),
  pirate: (vx) => {
    vx.boite(-1, 5, -7, 1, 7, -5, "#141414");
    vx.boite(-2, 2, -7, -1, 5, -6, "#141414");
    vx.boite(1, 2, -7, 2, 5, -6, "#F5F5F5");
  },
  aviateur: (vx) => {
    for (const x of [-4, 1]) vx.boite(x, 5, 5, x + 3, 8, 6, "#8D6E63"), vx.boite(x + 1, 6, 6, x + 2, 7, 7, "#80DEEA");
  },
  mineur: (vx) => {
    vx.bord(8, 6, 2, "#F2C230");
    vx.boite(-1, 5, 5, 1, 8, 7, "#8C8C8C");
    vx.boite(-1, 6, 7, 1, 7, 8, "#FFF8C4");
  },
  fleurs: (vx) => {
    const fleurs = ["#E91E63", "#FFEB3B", "#FFFFFF", "#9C27B0", "#FF7043"];
    let i = 0;
    for (let x = -5; x < 5; x += 2) for (const z of [-6, 5]) vx.boite(x, 7, z, x + 1, 9, z + 1, fleurs[i++ % 5]);
    for (let z = -4; z < 4; z += 2) for (const x of [-6, 5]) vx.boite(x, 7, z, x + 1, 9, z + 1, fleurs[i++ % 5]);
  },
  audio: (vx) => {
    vx.boite(-7, 2, -2, -5, 7, 2, "#263238");
    vx.boite(5, 2, -2, 7, 7, 2, "#263238");
    vx.boite(-7, 3, -1, -6, 6, 1, "#E53935");
    vx.boite(6, 3, -1, 7, 6, 1, "#E53935");
    vx.boite(-6, 7, -1, -5, 10, 1, "#37474F");
    vx.boite(5, 7, -1, 6, 10, 1, "#37474F");
    vx.boite(-5, 10, -1, 5, 11, 1, "#37474F");
  },
  chevalier: (vx) => {
    vx.boite(-1, 9, -2, 1, 13, 0, "#C62828");
    vx.boite(-1, 12, -4, 1, 13, -2, "#C62828");
    vx.boite(-1, 9, -3, 1, 12, -2, "#B71C1C");
  },
  create: (vx) => {
    for (const x of [-4, 1]) vx.boite(x, 5, 5, x + 3, 8, 7, "#B5862E"), vx.boite(x + 1, 6, 7, x + 2, 7, 8, "#E1F5FE");
  },
  sorciere: (vx) => {
    vx.rond(9, 8, "#3A1466", 1);
    vx.rond(10, 4, "#4A148C", 2);
    vx.rond(10, 4.2, OR, 1, 0, 0, 3.4);
    vx.rond(12, 3, "#4A148C", 2);
    vx.rond(14, 2, "#4A148C", 2, 0, -0.5);
    vx.boite(-1, 16, -2, 1, 18, 0, "#4A148C");
    vx.boite(-1, 17, -4, 0, 18, -2, "#4A148C");
  },
  astronaute: (vx) => {
    vx.boite(3, 9, -2, 4, 13, -1, "#B0BEC5");
    vx.boite(2, 13, -3, 5, 14, 0, "#E53935");
  },
  couronne: (vx) => {
    for (const [x, z] of [[-5, -5], [-5, 4], [4, -5], [4, 4], [-1, 4], [0, -5], [-5, 0], [4, -1]]) vx.boite(x, 9, z, x + 1, 11, z + 1, OR);
    vx.boite(-1, 9, 4, 1, 10, 5, "#E53935");
  },
  aureole: (vx) => {
    vx.enlever(-10, -10, -10, 10, 20, 10);
    vx.bord(11, 4, 1, "#FFE57F");
    vx.bord(11, 3, 1, "#FFF8E1");
  },
  "couronne-fondateur": (vx) => {
    for (const [x, z] of [[-5, -5], [-5, 4], [4, -5], [4, 4], [-1, 4], [0, -5], [-5, 0], [4, -1]]) vx.boite(x, 9, z, x + 1, 12, z + 1, OR);
    vx.rond(9, 4, "#6A1B9A", 3, 0, 0);
    vx.boite(-1, 12, -1, 1, 15, 1, OR);
    vx.boite(-2, 13, -1, 2, 14, 1, OR);
    vx.boite(-1, 9, 5, 1, 11, 6, "#80DEEA");
  },
  laurier: (vx) => {
    for (let x = -5; x <= 4; x += 3) vx.boite(x, 6, 5, x + 2, 7, 6, "#9CCC65");
    for (let z = -5; z <= 4; z += 3) for (const x of [-6, 5]) vx.boite(x, 6, z, x + 1, 7, z + 2, "#9CCC65");
  },
  bicorne: (vx) => {
    vx.boite(-8, 8, -1, 8, 11, 2, NOIR);
    vx.boite(-6, 11, -1, 6, 13, 2, NOIR);
    vx.boite(-3, 13, -1, 3, 14, 2, NOIR);
    vx.boite(-8, 8, 2, 8, 9, 3, OR);
    vx.boite(-1, 10, 2, 2, 13, 3, "#1E3FA8");
    vx.boite(0, 11, 3, 1, 12, 4, "#D62828");
  },
  paille: (vx) => {
    vx.rond(8, 8.5, (x, z) => ((x + z) % 2 ? "#E8C56A" : "#D9B04E"), 1, 0, 0, 5);
    vx.boite(-4, 8, -4, 4, 12, 4, (x, y) => (y === 8 ? "#C62828" : (x + y) % 2 ? "#E8C56A" : "#D9B04E"));
  },
  sherlock: (vx) => {
    vx.boite(-3, 7, 5, 3, 8, 7, "#8D6E63");
    vx.boite(-3, 7, -7, 3, 8, -5, "#8D6E63");
    vx.boite(-6, 2, -2, -5, 7, 2, "#795548");
    vx.boite(5, 2, -2, 6, 7, 2, "#795548");
    vx.boite(-1, 9, -1, 1, 10, 1, "#6D4C41");
  },
  sombrero: (vx) => {
    vx.rond(8, 11, (x, z, d) => (d > 10 ? "#C62828" : d > 9 ? "#2E7D32" : "#E3B341"), 1, 0, 0, 4.5);
    vx.rond(9, 11, "#E3B341", 1, 0, 0, 10);
    vx.rond(8, 4.5, "#E3B341", 3);
    vx.rond(11, 3.5, "#E3B341", 2);
    vx.rond(9, 4.6, "#C62828", 1, 0, 0, 3.8);
  },
  "casque-viking": (vx) => {
    const corne = "#F3E9D2";
    for (const s of [-1, 1]) {
      const x = s > 0 ? 5 : -6;
      vx.boite(x, 5, -1, x + 1, 7, 1, corne);
      vx.boite(x + s, 6, -1, x + s + 1, 9, 1, corne);
      vx.boite(x + 2 * s, 8, -1, x + 2 * s + 1, 11, 0, corne);
      vx.boite(x + 2 * s, 11, -1, x + 2 * s + 1, 12, 0, "#BDB39C");
    }
  },
  cowboy: (vx) => {
    vx.rond(8, 8, "#6D4C41", 1, 0, 0, 4);
    vx.rond(9, 8, "#6D4C41", 1, 0, 0, 7);
    vx.boite(-4, 8, -4, 4, 11, 4, "#795548");
    vx.boite(-4, 8, -4, 4, 9, 4, "#3E2723");
    vx.enlever(-1, 10, -4, 1, 11, 4);
  },
  nemes: (vx) => {
    const raye = (x, y) => (y % 2 ? "#E8B738" : "#1F4FB8");
    vx.boite(-6, -5, 1, -4, 5, 3, raye);
    vx.boite(4, -5, 1, 6, 5, 3, raye);
    vx.boite(-1, 6, 5, 1, 8, 6, "#E8B738");
    vx.boite(-2, -2, -6, 2, 5, -5, raye);
  },
  kabuto: (vx) => {
    vx.boite(-3, 8, 5, 3, 9, 6, OR);
    vx.boite(-5, 9, 5, -3, 12, 6, OR);
    vx.boite(3, 9, 5, 5, 12, 6, OR);
    vx.boite(-6, 1, -6, 6, 3, -5, "#1B1B1F");
    vx.boite(-7, 0, -5, -5, 3, 2, "#1B1B1F");
    vx.boite(5, 0, -5, 7, 3, 2, "#1B1B1F");
  },
  turban: (vx) => {
    vx.rond(8, 5.5, (x, z) => ((x - z) % 3 ? "#FAFAFA" : "#E0E0E0"), 2);
    vx.rond(10, 4.5, (x, z) => ((x + z) % 3 ? "#FAFAFA" : "#E0E0E0"), 2);
    vx.boite(-1, 7, 5, 1, 9, 6, "#C62828");
    vx.boite(0, 9, 5, 1, 11, 6, "#E8B738");
  },
  "haut-de-forme": (vx) => {
    vx.rond(8, 7, "#141414", 1);
    vx.boite(-4, 9, -4, 4, 16, 4, "#1C1C1C");
    vx.boite(-4, 9, -4, 4, 10, 4, "#B71C1C");
  },
  beret: (vx) => {
    vx.rond(8, 5.5, "#1C1C22", 2, 1, 0);
    vx.boite(1, 10, 0, 2, 11, 1, "#1C1C22");
  },
  legionnaire: (vx) => {
    vx.boite(-1, 9, -5, 1, 12, 5, "#C62828");
    vx.boite(-1, 12, -4, 1, 13, 4, "#E53935");
    vx.boite(-6, 2, -3, -5, 6, 3, "#B8862B");
    vx.boite(5, 2, -3, 6, 6, 3, "#B8862B");
    vx.boite(-4, 0, -6, 4, 2, -5, "#B8862B");
  },
  toque: (vx) => {
    vx.boite(-4, 9, -4, 4, 13, 4, BLANC);
    vx.rond(13, 5.5, "#FFFFFF", 2);
    vx.rond(15, 3.5, "#FAFAFA", 1);
  },
};

/** Masques : en plus de la coque, ce qui sort du visage. */
const MASQUES = {
  peste: (vx) => {
    vx.boite(-1, 2, 5, 1, 4, 7, "#3E3A33");
    vx.boite(-1, 2, 7, 1, 3, 9, "#3E3A33");
    vx.boite(-1, 1, 9, 0, 2, 10, "#2B2B2B");
    vx.boite(-6, 4, -5, 6, 5, 5, "#2B2B2B");
  },
  "cochon-casse": (vx) => {
    vx.boite(-2, 1, 5, 2, 3, 6, "#E07A8C");
    vx.boite(-1, 2, 6, 0, 3, 7, "#7A2E3A");
    vx.boite(0, 2, 6, 1, 3, 7, "#7A2E3A");
    vx.boite(-5, 8, -1, -3, 10, 1, "#D9768A");
    vx.boite(3, 8, -1, 5, 10, 1, "#D9768A");
  },
  oni: (vx) => {
    vx.boite(-4, 8, 1, -2, 10, 3, "#F5F1E6");
    vx.boite(-4, 10, 1, -3, 12, 2, "#F5F1E6");
    vx.boite(2, 8, 1, 4, 10, 3, "#F5F1E6");
    vx.boite(3, 10, 1, 4, 12, 2, "#F5F1E6");
    vx.boite(-3, 0, 5, -2, 2, 6, BLANC);
    vx.boite(2, 0, 5, 3, 2, 6, BLANC);
  },
  kitsune: (vx) => {
    vx.boite(-4, 8, 2, -2, 11, 4, "#FAF7F0");
    vx.boite(2, 8, 2, 4, 11, 4, "#FAF7F0");
    vx.boite(-3, 9, 3, -2, 10, 4, "#D32F2F");
    vx.boite(2, 9, 3, 3, 10, 4, "#D32F2F");
    vx.boite(-1, 1, 5, 1, 3, 7, "#FAF7F0");
  },
  // le masque d'or : du relief comme sur le vrai (le front bombé, les sourcils et le trait des yeux en
  // lapis-lazuli, l'arête du nez, les lèvres, les joues) et la longue barbe tressée sous le menton
  "masque-or": (vx) => {
    const OR = "#E8B738", OR_CLAIR = "#FFE08A", OR_SOMBRE = "#B88A22", LAPIS = "#1F4FB8";
    // le front et les tempes en avant
    vx.boite(-3, 6, 5, 3, 8, 6, (x, y) => (y === 7 && x % 2 === 0 ? OR_CLAIR : OR));
    // les sourcils et le trait des yeux, en lapis
    vx.boite(-4, 5, 5, -1, 6, 6, LAPIS), vx.boite(1, 5, 5, 4, 6, 6, LAPIS);
    vx.mettre(-5, 4, 5, LAPIS), vx.mettre(4, 4, 5, LAPIS);
    // l'arête et le bout du nez, les narines plus sombres
    vx.boite(-1, 2, 5, 1, 5, 6, OR);
    vx.boite(-1, 2, 6, 1, 3, 7, OR_CLAIR);
    vx.mettre(-1, 2, 5, OR_SOMBRE), vx.mettre(0, 2, 5, OR_SOMBRE);
    // les lèvres pleines, et les joues pommelées
    vx.boite(-2, 1, 5, 2, 2, 6, OR_SOMBRE);
    for (const x of [-4, 3]) vx.boite(x, 2, 5, x + 1, 4, 6, OR);
    // la barbe tressée, rayée d'or et de lapis, et son bout recourbé
    vx.boite(-1, -4, 4, 1, 0, 5, (x, y) => (y % 2 ? LAPIS : OR));
    vx.boite(-1, -5, 5, 1, -4, 6, OR);
  },
  "chasseur-primes": (vx) => {
    vx.boite(5, 4, 0, 6, 11, 1, "#9AA0AA");
    vx.boite(5, 9, 1, 6, 10, 4, "#9AA0AA");
  },
  "masque-gaz": (vx) => {
    vx.boite(-1, 0, 5, 1, 2, 8, "#6B6F5C");
    vx.boite(-2, -1, 8, 2, 3, 9, "#3A3F36");
    for (const x of [-4, 1]) vx.boite(x, 3, 5, x + 3, 6, 6, "#3A3F36");
  },
  "clown-casse": (vx) => vx.boite(-1, 2, 5, 1, 4, 7, "#E01B24"),
  venitien: (vx) => {
    vx.boite(4, 5, 0, 5, 11, 1, "#7B1FA2");
    vx.boite(4, 9, -2, 5, 12, 0, "#9C27B0");
    vx.boite(4, 11, -4, 5, 13, -2, "#CE93D8");
  },
  "soldat-empire": (vx) => vx.boite(-6, -1, -6, 6, 1, -5, "#F4F4F2"),
  "homme-fer": (vx) => vx.boite(-1, 0, 5, 1, 1, 6, "#A07A1C"),
  hockey: (vx) => vx.boite(-5, 6, -5, 5, 7, -4, "#3A3A3A"),
  luchador: (vx) => vx.boite(-1, -3, -5, 1, 0, -4, "#FDD835"),
  "fantome-hurlant": (vx) => vx.boite(-5, -2, -6, 5, 0, 4, "#0C0C0E"),
};

/** Objets de dos : le volume de chacun (en plus des sangles). `p` : profondeur du dessin du dos. */
const DOS = {
  "sac-aventurier": { p: 3, plus: (vx) => vx.boite(-5, 10, -7, 5, 12, -4, (x) => (x % 2 ? "#5C7A3A" : "#4A6630")) },
  "sac-parachute": { p: 3, plus: (vx) => vx.boite(-1, 11, -5, 1, 13, -4, "#2B2B33") },
  "sac-randonnee": { p: 4, plus: (vx) => { vx.boite(-5, -1, -7, 5, 1, -3, (x) => (x % 2 ? "#26A69A" : "#00897B")); } },
  cartable: { p: 3 },
  "sac-livreur": {
    p: 5,
    plus: (vx, s) => {
      const [fond, bord] = { orange: ["#F08A24", "#B85E0C"], bleu: ["#3F6FD8", "#23448F"] }[s && s.id] || ["#2BB673", "#1B7F4E"];
      const lapin = [".X..X.", ".X..X.", "XXXXXX", "X.XX.X", "XXXXXX", ".XXXX."]; // comme sur le dessin (u = 3 - x, v = 11 - y)
      vx.boite(-4, 2, -8, 4, 12, -3, (x, y, z) => {
        if (y === 11 || y === 2 || x === -4 || x === 3) return bord;
        const l = z === -8 && lapin[11 - y - 2];
        return l && l[3 - x - 1] === "X" ? "#FFFFFF" : fond;
      });
    },
  },
  jetpack: {
    p: 3,
    plus: (vx) => {
      for (const x of [-4, 1]) {
        vx.boite(x, 1, -6, x + 3, 12, -3, (x2, y) => (y % 4 === 2 ? "#D94A2B" : "#C9D1D9"));
        vx.boite(x + 1, -1, -5, x + 2, 1, -4, "#3A3F45");
        vx.boite(x + 1, -4, -5, x + 2, -1, -4, (a, y) => (y === -2 ? "#FFB74D" : "#FF5722"));
      }
    },
  },
  "bouteilles-plongee": {
    p: 0,
    plus: (vx) => {
      for (const x of [-4, 1]) {
        vx.boite(x, 0, -6, x + 3, 11, -3, (a, y) => (y === 7 ? "#212121" : "#FDD835"));
        vx.boite(x + 1, 11, -5, x + 2, 13, -4, "#9E9E9E");
      }
    },
  },
  "coffre-dos": { p: 5 },
  "hotte-noel": {
    p: 4,
    plus: (vx) => {
      vx.boite(-4, 11, -6, -1, 14, -3, "#43A047");
      vx.boite(0, 11, -7, 3, 15, -4, "#1E88E5");
      vx.boite(-2, 13, -5, 1, 16, -3, "#FDD835");
    },
  },
  peluche: { p: 2, plus: (vx) => { vx.boite(-3, 11, -5, -1, 13, -4, "#6D4C41"); vx.boite(1, 11, -5, 3, 13, -4, "#6D4C41"); vx.boite(-1, 8, -6, 1, 9, -5, "#D7CCC8"); } },
  carapace: {
    p: 2,
    plus: (vx) => {
      // les écailles du dessin (u = 3 - x, v = 11 - y) prolongées sur tout le dôme
      const ecaille = (x, y) => {
        const u = 3 - x, v = 11 - y;
        if ((v % 4 === 0 && v > 0) || (u + Math.floor(v / 4)) % 3 === 0) return "#33691E";
        return (x * 7 + y * 3) % 5 ? "#7CB342" : "#689F38";
      };
      vx.boite(-4, 1, -5, 4, 11, -4, ecaille);
      vx.boite(-3, 2, -6, 3, 10, -5, ecaille);
      vx.boite(-2, 4, -7, 2, 8, -6, ecaille);
    },
  },
  claymore: {
    p: 0,
    plus: (vx) => {
      vx.boite(-1, -4, -4, 1, 10, -3, (x) => (x < 0 ? "#ECEFF1" : "#B0BEC5"));
      vx.boite(-4, 10, -4, 4, 11, -3, (x) => (Math.abs(x + 0.5) > 3 ? OR : "#8D6E63"));
      vx.boite(-1, 11, -4, 1, 15, -3, "#5D4037");
      vx.boite(-1, 15, -4, 1, 16, -3, OR);
    },
  },
  fourreau: {
    p: 0,
    plus: (vx) => {
      vx.trait(-5, -2, 3, 11, -4, -3, 0.8, "#7A1D1D");
      vx.trait(3, 11, 4, 12.5, -4, -3, 0.9, OR);
      vx.trait(4, 12.5, 7, 17, -4, -3, 0.7, (t, x, y) => ((x + y) % 2 ? "#F5F1E6" : "#1B1B1F"));
    },
  },
  "katanas-croises": {
    p: 0,
    plus: (vx) => {
      vx.trait(-5, -2, 4, 12, -4, -3, 0.7, "#212121");
      vx.trait(5, -2, -4, 12, -5, -4, 0.7, "#37474F");
      vx.trait(4, 12, 7, 16, -4, -3, 0.6, (t, x, y) => ((x + y) % 2 ? "#ECEFF1" : "#212121"));
      vx.trait(-4, 12, -7, 16, -5, -4, 0.6, (t, x, y) => ((x + y) % 2 ? "#ECEFF1" : "#212121"));
    },
  },
  "epee-geante": {
    p: 0,
    plus: (vx) => {
      vx.boite(-3, -6, -5, 3, 11, -3, (x, y) => (y === 6 && (x === -2 || x === 1) ? null : x === -3 ? "#ECEFF1" : "#90A4AE"));
      vx.boite(-4, 11, -5, 4, 12, -3, "#78909C");
      vx.boite(-1, 12, -5, 1, 17, -3, "#3E2723");
    },
  },
  "epee-legende": {
    p: 0,
    plus: (vx) => {
      vx.boite(-1, -3, -5, 1, 11, -3, (x, y) => (y % 3 === 0 ? OR : "#4527A0"));
      vx.boite(-4, 11, -5, 4, 12, -3, "#3949AB");
      vx.boite(-4, 12, -5, -3, 13, -3, "#5C6BC0");
      vx.boite(3, 12, -5, 4, 13, -3, "#5C6BC0");
      vx.boite(-1, 12, -5, 1, 15, -3, "#3949AB");
      vx.boite(-1, 15, -5, 1, 16, -3, OR);
    },
  },
  "hache-bucheron": {
    p: 0,
    plus: (vx) => {
      vx.trait(-4, -2, 3, 14, -4, -3, 0.7, "#A1887F");
      vx.boite(2, 12, -5, 7, 16, -3, (x) => (x === 6 ? "#ECEFF1" : "#90A4AE"));
    },
  },
  "pioche-diamant": {
    p: 0,
    plus: (vx) => {
      // plus petite : le fer reste sous la tête (y ≤ 11)
      vx.boite(-1, 0, -4, 1, 10, -3, (x) => (x ? "#8D6E63" : "#6D4C41"));
      vx.boite(-4, 10, -5, 4, 12, -3, "#4DD0E1");
      vx.boite(-5, 9, -5, -4, 11, -3, "#26C6DA");
      vx.boite(4, 9, -5, 5, 11, -3, "#26C6DA");
    },
  },
  trident: {
    p: 0,
    plus: (vx) => {
      vx.boite(0, -4, -4, 1, 14, -3, (x, y) => (y % 3 ? "#00897B" : "#4DB6AC"));
      vx.boite(-3, 14, -4, 4, 15, -3, OR);
      for (const x of [-3, 0, 3]) vx.boite(x, 15, -4, x + 1, 19, -3, "#FFD54F");
    },
  },
  "arc-chasseur": {
    p: 0,
    plus: (vx) => {
      // droit et vertical, sous la tête : le bois, ses deux bouts recourbés, et la corde
      for (let y = -2; y <= 11; y++) {
        const x = y <= -1 || y >= 10 ? 1 : 2;
        const c = y >= 4 && y <= 5 ? "#4E342E" : "#8D6E63";
        vx.mettre(x, y, -4, c);
        vx.mettre(x + 1, y, -4, y >= 4 && y <= 5 ? "#3E2723" : "#6D4C41");
      }
      vx.boite(-1, -2, -4, 0, 12, -3, "#ECEFF1");
    },
  },
  carquois: {
    p: 0,
    plus: (vx) => {
      // plus petit : les plumes s'arrêtent sous la tête (y ≤ 11)
      vx.trait(-2, 1, 1, 8, -6, -3, 1.1, (t, x, y, z) => (t < 0.06 || t > 0.94 ? "#3E2412" : "#7A4E2A"));
      for (const [x, z] of [[0, -5], [2, -4], [1, -6]]) {
        vx.boite(x, 8, z, x + 1, 10, z + 1, "#B08D57");
        vx.boite(x, 10, z, x + 1, 12, z + 1, x % 2 ? "#43A047" : "#2E7D32");
      }
    },
  },
  "bouclier-spartiate": { p: 1, ecart: 1, plus: (vx) => vx.disque(0, 6, 1.2, -5, -4, OR) },
  "bouclier-viking": { p: 1, ecart: 1, plus: (vx) => vx.disque(0, 6, 1.3, -5, -4, "#9E9E9E") },
  "bouclier-croise": { p: 1, ecart: 1 },
  guitare: {
    p: 0,
    plus: (vx) => {
      vx.disque(-1, 3, 3.2, -6, -4, (d) => (d < 1 ? NOIR : "#C62828"));
      vx.trait(0, 5, 4, 15, -5, -4, 0.6, "#8D6E63");
      vx.boite(3, 15, -5, 6, 17, -4, NOIR);
    },
  },
  "planche-surf": {
    p: 0,
    plus: (vx) => {
      // le haut reste sous la tête ; elle descend jusqu'aux mollets
      for (let y = -9; y <= 11; y++) {
        const demi = y < -7 || y > 9 ? 1 : 2.5;
        for (let x = Math.floor(-demi); x < Math.ceil(demi); x++) vx.mettre(x, y, -4, x === -1 || x === 0 ? "#FF7043" : "#4FC3F7");
      }
    },
  },
};

/** Le modèle 3D d'un cosmétique, ou null (les capes restent des capes).
 *  `style` (facultatif) : { filtre } pour un style de couleur (le dessin reste celui d'origine, le
 *  filtre teinte chaque voxel), ou un style de personnage (son `dessin` et son `relief` le reçoivent). */
function modele(type, c, style = null) {
  const filtre = style && style.filtre ? style.filtre : null;
  // décrit seulement en 3D (outils/nouveautes.js, outils/armes.js) : les voxels tels quels
  if (c.forme3d && type !== "cape") {
    const vx = new Voxels(filtre);
    c.forme3d(vx, style || (c.styles && c.styles[0]) || {});
    if (type === "ailes") vx.plafonner();
    return { parties: [{ os: type === "ailes" ? "corps" : "tete", cubes: vx.cubes() }] };
  }
  if (type === "chapeau" || type === "masque") {
    const vx = new Voxels(filtre);
    coqueTete(vx, c.dessin);
    const plus = c.relief || (type === "chapeau" ? CHAPEAUX : MASQUES)[c.id];
    if (plus) plus(vx, style);
    return { parties: [{ os: "tete", cubes: vx.cubes() }] };
  }
  if (type === "ailes") {
    // vraies ailes : deux ailes en relief, inclinées comme des élytres
    if (!c.dos && c.dessin) {
      return {
        parties: [
          { os: "corps", pivot: [1, 12, -3], rot: [0.22, 0.32], cubes: aile(c.dessin, 1, filtre).cubes() },
          { os: "corps", pivot: [-1, 12, -3], rot: [0.22, -0.32], cubes: aile(c.dessin, -1, filtre).cubes() },
        ],
      };
    }
    const d = DOS[c.id] || {};
    const vx = new Voxels(filtre);
    if (d.p === 0) sangles(vx, c.dos);
    else reliefDos(vx, c.dos, { profondeur: d.p || 3, ecart: d.ecart || 0 });
    if (d.plus) d.plus(vx, style);
    vx.plafonner();
    return { parties: [{ os: "corps", cubes: vx.cubes() }] };
  }
  return null;
}

module.exports = { modele, Voxels, MASQUES };
