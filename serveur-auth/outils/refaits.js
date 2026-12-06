// Les cosmétiques refaits en vrais volumes (hommages, sans nom ni logo) : le masque de l'homme de
// fer, le masque du héros araignée et la coiffure du super guerrier. Les anciennes versions étaient
// un dessin sur le calque du skin, avec peu de relief : la tête du skin (ses cheveux, son visage)
// passait au travers. Ici, tout est décrit en 3D (forme3d) et couvre ce qu'il faut de la tête ; le
// générateur en déduit le dessin du skin pour le jeu sans mod (outils/generer-cosmetiques.js).
//
// Repères (pixels du skin) : tête x -4..3, y 0..7, z -4..3, le visage vers +z ; la coque du calque
// est à 1 px autour (x = -5 ou 4, z = -5 ou 4, dessus y = 8), le relief commence à z = 5 devant.
// Un pixel du visage (u de 0 à 7 vu de face, v de 0 en haut à 7) est en x = -4 + u, y = 7 - v.
"use strict";

const mod = (a, n) => ((a % n) + n) % n;
const X = (u) => -4 + u;
const Y = (v) => 7 - v;

/** Un cône (une mèche, une pointe) de a à b, du rayon r0 au rayon r1 ; sans écraser l'existant. */
function cone(vx, a, b, r0, r1, couleur) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d) || 1;
  for (let s = 0; s <= L; s += 0.3) {
    const t = s / L;
    const r = r0 + (r1 - r0) * t;
    const c = [0, 1, 2].map((k) => a[k] + d[k] * t);
    for (let x = Math.floor(c[0] - r); x <= Math.ceil(c[0] + r); x++)
      for (let y = Math.floor(c[1] - r); y <= Math.ceil(c[1] + r); y++)
        for (let z = Math.floor(c[2] - r); z <= Math.ceil(c[2] + r); z++)
          if (Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1], z + 0.5 - c[2]) <= r + 0.15 && !vx.a(x, y, z)) vx.mettre(x, y, z, typeof couleur === "function" ? couleur(t, x, y, z) : couleur);
  }
}

/** De vraies mèches, après la construction d'une coiffure : sur le dessus du crâne, des bandes qui
 *  vont du front vers la nuque (un trait sombre entre deux mèches, des reflets clairs) ; dans le dos,
 *  des mèches verticales qui finissent en pointes sous la nuque. Les grandes pointes restent telles quelles. */
function vraiesMeches(vx, [sombre, base, clair], { dessusMax = 9, dosZ = -5 } = {}) {
  const pts = [...vx.m.keys()].map((k) => k.split(",").map(Number));
  const mm = (a, n) => ((a % n) + n) % n;
  // le trait entre deux mèches : un ton entre la base et le sombre (pas un trait noir)
  const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const entreDeux = "#" + rvb(base).map((k, i) => Math.round((k + rvb(sombre)[i]) / 2).toString(16).padStart(2, "0")).join("");
  for (const [x, y, z] of pts) {
    const libreDessus = !vx.a(x, y + 1, z);
    const libreDos = !vx.a(x, y, z - 1);
    if (libreDessus && y >= 8 && y <= dessusMax && z >= -5 && z <= 4) {
      // une mèche fait 3 px de large ; le trait entre deux est interrompu, un reflet court dessus
      const bande = Math.floor((x + 6) / 3);
      const entre = mm(x + 6, 3) === 0 && mm(z + bande, 4) !== 0;
      vx.mettre(x, y, z, entre ? entreDeux : mm(z - bande * 3, 7) === 0 ? clair : base);
    } else if (libreDos && z <= dosZ && y >= -16 && y <= 8) {
      const entre = mm(x + 6, 3) === 0 && mm(y + x, 4) !== 0;
      vx.mettre(x, y, z, entre ? entreDeux : mm(y * 2 + x * 3, 9) === 0 ? clair : base);
    }
  }
  // les pointes des mèches, sous la nuque : au milieu de chaque mèche, une pointe d'un ou deux pixels
  const bas = new Map();
  for (const [x, y, z] of pts) if (z <= dosZ && (!bas.has(x) || y < bas.get(x)[0] || (y === bas.get(x)[0] && z < bas.get(x)[1]))) bas.set(x, [y, z]);
  for (const [x, [y, z]] of bas) {
    if (mm(x + 6, 3) !== 1) continue;
    vx.mettre(x, y - 1, z, base);
    if (mm(x + 6, 6) === 1) vx.mettre(x, y - 2, z, entreDeux);
  }
}/** Toute la coque de la tête (dessus, côtés, nuque, visage) : un casque ou une cagoule complète.
 *  c(face, u, v) → couleur ; face : « devant », « arriere », « droite », « gauche », « dessus ». */
function coque(vx, c) {
  for (let v = 0; v < 8; v++)
    for (let u = 0; u < 8; u++) {
      vx.mettre(X(u), Y(v), 4, c("devant", u, v));
      vx.mettre(3 - u, Y(v), -5, c("arriere", u, v));
      vx.mettre(-5, Y(v), -4 + u, c("droite", u, v));
      vx.mettre(4, Y(v), 3 - u, c("gauche", u, v));
      vx.mettre(X(u), 8, -4 + v, c("dessus", u, v));
    }
  // les arêtes et les coins de la coque (sinon on voit la tête par les angles)
  for (let y = 0; y <= 8; y++)
    for (const [x, z] of [[-5, -5], [-5, 4], [4, -5], [4, 4]]) vx.mettre(x, y, z, c(z > 0 ? "devant" : "arriere", x < 0 ? 0 : 7, Math.max(0, 7 - y)));
  for (let k = -4; k <= 3; k++) {
    vx.mettre(k, 8, -5, c("dessus", k + 4, 0));
    vx.mettre(k, 8, 4, c("dessus", k + 4, 7));
    vx.mettre(-5, 8, k, c("dessus", 0, k + 4));
    vx.mettre(4, 8, k, c("dessus", 7, k + 4));
  }
}

/** Une calotte de cheveux : le dessus et le tour de la tête de y = bas à 7 (sans le visage). */
function calotte(vx, c, bas = 4, basArriere = bas) {
  const col = (x, y, z) => (typeof c === "function" ? c(x, y, z) : c);
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, 8, z, col(x, 8, z));
  for (let y = Math.min(bas, basArriere); y <= 7; y++) {
    for (let x = -5; x <= 4; x++) if (y >= basArriere) vx.mettre(x, y, -5, col(x, y, -5));
    for (let z = -5; z <= 4; z++) {
      const b = z < -1 ? basArriere : bas;
      if (y >= b) vx.mettre(-5, y, z, col(-5, y, z)), vx.mettre(4, y, z, col(4, y, z));
    }
  }
}

module.exports = ({ C }) => {
  // ───────────────────────── Le masque de l'homme de fer ─────────────────────────
  // un vrai casque : rouge tout autour, la plaque d'or en relief sur le visage, les fentes des yeux
  // qui brillent, les joues et la mâchoire dessinées
  const ROUGE = "#B3121B";
  const ROUGE_SOMBRE = "#7A0A12";
  const OR = "#E8B738";
  const OR_SOMBRE = "#A07A1C";
  const LUEUR = "#CFF6FF";
  // le visage, pixel par pixel : R rouge, O or, o or sombre (contours), L lueur des yeux
  const FACE_FER = ["ROOOOOOR", "ROOOOOOR", "RoOOOOoR", "RLLOOLLR", "ROOOOOOR", "RROooORR", "RROOOORR", "RRROORRR"];
  const fer = (ch) => ({ R: ROUGE, O: OR, o: OR_SOMBRE, L: LUEUR }[ch] || ROUGE);
  const hommeFer = {
    id: "homme-fer", nom: "Masque de l'homme de fer", rarete: "legendaire", acces: "points", categorie: "Super-héros",
    description: "Un vrai casque d'armure : rouge tout autour, la plaque d'or en relief et des yeux qui brillent. Génie, milliardaire, et cubique.",
    forme3d: (vx) => {
      coque(vx, (f, u, v) => {
        if (f === "devant") return fer(FACE_FER[v][u]);
        if (f === "dessus") return u === 3 || u === 4 ? (v > 3 ? OR : ROUGE_SOMBRE) : ROUGE;
        // les côtés : le rond de l'oreille et les lignes de l'armure
        if (f === "droite" || f === "gauche") {
          const n = f === "droite" ? u : 7 - u; // 7 près du visage
          if (Math.hypot(n - 3.5, v - 4) < 1.6) return Math.hypot(n - 3.5, v - 4) < 0.8 ? OR : ROUGE_SOMBRE;
          return v === 1 || n === 6 ? ROUGE_SOMBRE : ROUGE;
        }
        return v === 2 || v === 6 ? ROUGE_SOMBRE : ROUGE;
      });
      // la plaque d'or en relief, les yeux en creux qui brillent
      for (let v = 0; v < 8; v++)
        for (let u = 1; u < 7; u++) {
          const ch = FACE_FER[v][u];
          if (ch === "O" || ch === "o") vx.mettre(X(u), Y(v), 5, fer(ch));
        }
      for (const u of [1, 2, 5, 6]) vx.mettre(X(u), Y(3), 5, LUEUR);
      // le front bombé et la crête du casque
      vx.boite(-3, 9, -3, 3, 10, 3, ROUGE);
      // la mâchoire, un peu plus large que la plaque
      vx.boite(-3, 0, 5, 3, 1, 6, OR_SOMBRE);
    },
  };

  // ───────────────────────── Le masque du héros araignée ─────────────────────────
  const ARAIGNEE = [
    { id: "classique", nom: "Classique", fond: "#D41F2A", toile: "#3A0508", oeil: "#F7F7F7", bord: "#101010", cote: "#1E4FB0" },
    { id: "symbiote", nom: "Symbiote", acces: "jetons", fond: "#121217", toile: "#34344A", oeil: "#FFFFFF", bord: "#000000", emblem: "#F2F2F2" },
    { id: "nuit", nom: "Fils de la nuit", acces: "jetons", fond: "#141418", toile: "#C4151D", oeil: "#FFFFFF", bord: "#C4151D" },
    { id: "futur", nom: "Futur", fond: "#1B2A6B", toile: "#0B1238", oeil: "#E8231F", bord: "#E8231F" },
    { id: "fer", nom: "Araignée de fer", acces: "vote", fond: "#B3121B", toile: "#E8B738", oeil: "#FFFFFF", bord: "#7A5A10", cote: "#E8B738" },
    { id: "spectre", nom: "Spectre", acces: "jetons", fond: "#F2F2F6", toile: "#8A93A8", oeil: "#BFF6FF", bord: "#E2307A" },
    { id: "noir", nom: "Détective", fond: "#2B2B2B", toile: "#111111", oeil: "#8A9099", bord: "#0A0A0A" },
  ];
  // Le visage dessiné pixel par pixel sur toute sa largeur vue de face : x de -5 à 4 (les colonnes
  // -5 et 4 sont les coins de la coque, sur les tempes), y de 7 (le front) à 0 (le menton).
  // E le blanc des yeux (une lentille en relief, z = 5), B leur cadre noir, W un fil de la toile,
  // . le rouge. Les yeux en amande : larges vers la tempe, où le blanc déborde, pointus vers le nez.
  const VISAGE = {
    7: "B.W.WW.W.B",
    6: "EB.WWWW.BE",
    5: "EEB....BEE",
    4: "EEEB..BEEE",
    3: "BEEB..BEEB",
    2: ".BBW..WBB.",
    1: "W..WWWW..W",
    0: ".W.W..W.W.",
  };
  const oeil = (x, y) => (VISAGE[y] && x >= -5 && x <= 4 ? VISAGE[y][x + 5] : ".");
  const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const enHex = (c) => "#" + c.map((k) => Math.max(0, Math.min(255, Math.round(k))).toString(16).padStart(2, "0")).join("");
  /** Plus sombre (f < 0) ou plus clair (f > 0). */
  const nuance = (h, f) => enHex(rvb(h).map((k) => (f < 0 ? k * (1 + f) : k + (255 - k) * f)));
  // La toile, calculée sur la tête comme sur une sphère centrée entre les yeux : 8 rayons qui partent
  // du nez et font le tour du crâne jusqu'à la nuque, et des anneaux qui s'affaissent entre deux
  // rayons, comme une vraie toile. Le fil suit ainsi la forme de la tête, d'une face à l'autre.
  const CENTRE = [0, 4.5, 0];
  const ANNEAUX = [1.15, 2.1];
  const fil = (x, y, z) => {
    const d = [x + 0.5 - CENTRE[0], y + 0.5 - CENTRE[1], z + 0.5 - CENTRE[2]];
    const r = Math.hypot(...d);
    const perp = Math.hypot(d[0], d[1]);
    const theta = Math.atan2(perp, d[2]); // 0 au visage, π à la nuque
    const phi = Math.atan2(d[1], d[0]);
    // les rayons tous les 45°, décalés de 22,5° : deux fils sur le dessus du crâne, deux sur chaque tempe
    const pas = Math.PI / 4;
    const decale = phi - pas / 2;
    const dPhi = Math.abs(decale - Math.round(decale / pas) * pas);
    if (perp * dPhi < 0.42 && theta > 0.3) return true;
    const affaisse = 0.06 * Math.abs(Math.cos(4 * phi));
    return ANNEAUX.some((t) => Math.abs(theta - (t - affaisse)) * r < 0.4);
  };
  // l'araignée stylisée sur la nuque, au centre de la toile (x de -3 à 2, y de 7 à 1)
  const ARAIGNEE_NUQUE = { 7: "S....S", 6: ".S..S.", 5: "S.SS.S", 4: ".SSSS.", 3: "S.SS.S", 2: ".S..S.", 1: "S....S" };
  const herosAraignee = {
    id: "heros-araignee", nom: "Masque du héros araignée", rarete: "epique", acces: "points", categorie: "Super-héros",
    description: "Une cagoule complète tissée d'une vraie toile qui fait le tour de la tête, de grands yeux blancs en amande posés en relief, cerclés de noir, et l'araignée sur la nuque. Ton sens d'araignée frétille, en sept styles.",
    styles: ARAIGNEE,
    forme3d: (vx, s) => {
      // les ombres : plus douces sur un fond clair, où un gris foncé ferait des taches
      const clair = rvb(s.fond).reduce((a, k) => a + k, 0) / 765 > 0.7;
      const ombre = nuance(s.fond, clair ? -0.1 : -0.28);
      const ombreFonde = nuance(s.fond, clair ? -0.2 : -0.48);
      const lumiere = [0, 0.8, 0.6]; // d'en haut et de face : le rouge fonce vers la nuque et le cou
      // la coque : toute la tête, du cou (y = 0) au dessus (y = 8)
      for (let x = -5; x <= 4; x++)
        for (let y = 0; y <= 8; y++)
          for (let z = -5; z <= 4; z++) {
            if (!(x === -5 || x === 4 || z === -5 || z === 4 || y === 8)) continue;
            let c;
            const visage = z === 4 && y <= 7;
            const o = visage ? oeil(x, y) : ".";
            // le cadre de l'œil continue sur la tempe, à côté du blanc qui déborde du coin
            const tempe = z === 3 && (x === -5 || x === 4) && oeil(x, y) === "E";
            const nuque = z === -5 && y >= 1 && x >= -4 && x <= 3;
            if (o === "E") c = s.oeil;
            else if (o === "B" || tempe) c = s.bord;
            else if (o === "W") c = s.toile;
            else if (nuque && ARAIGNEE_NUQUE[y] && x >= -3 && x <= 2 && ARAIGNEE_NUQUE[y][x + 3] === "S") c = s.emblem || s.bord;
            else if (s.cote && (x === -5 || x === 4) && y === 0 && z < 4) c = s.cote;
            else if (!nuque && !visage && fil(x, y, z)) c = s.toile; // autour de l'araignée, la toile s'efface
            else {
              const n = [x + 0.5, y + 0.5 - 4, z + 0.5];
              const l = (n[0] * lumiere[0] + n[1] * lumiere[1] + n[2] * lumiere[2]) / Math.hypot(...n);
              c = l < -0.5 ? ombreFonde : l < 0 ? ombre : s.fond;
            }
            vx.mettre(x, y, z, c);
          }
      // le blanc des yeux en relief, comme des lentilles posées sur le masque, jusque sur les tempes
      for (let x = -5; x <= 4; x++)
        for (let y = 1; y <= 7; y++) {
          const o = oeil(x, y);
          if (o === "E" || o === "B") vx.mettre(x, y, 5, o === "E" ? s.oeil : s.bord);
        }
    },
  };

  // ───────────────────────── La coiffure du super guerrier ─────────────────────────
  const GUERRIER = [
    { id: "dore", nom: "Super guerrier", c: ["#C98A0A", "#FFD43B", "#FFF3A0"] },
    { id: "base", nom: "Forme de base", c: ["#08080C", "#1A1A22", "#3A3A46"] },
    { id: "niveau-2", nom: "Niveau 2", acces: "jetons", c: ["#D89A10", "#FFE04D", "#FFFBD0"], eclairs: "#BFE9FF" },
    { id: "niveau-3", nom: "Niveau 3", acces: "vote", c: ["#C98A0A", "#FFD033", "#FFF0A0"], long: true },
    { id: "divin", nom: "Divin", acces: "jetons", c: ["#7A0C26", "#E0245E", "#FF8AA8"] },
    { id: "divin-bleu", nom: "Divin bleu", acces: "jetons", fois: 2, c: ["#0D5FA3", "#38B6FF", "#C2F0FF"] },
    { id: "instinct", nom: "Instinct ultime", acces: "vote", c: ["#5E667F", "#C9CFE0", "#F7F8FF"], aura: "#B9A8FF" },
  ];
  const superGuerrier = {
    id: "super-guerrier", nom: "Cheveux du super guerrier", rarete: "mythique", acces: "loterie", categorie: "Mangas",
    description: "Des mèches dressées par la colère qui couvrent toute la tête, et une aura qui ne trompe pas. Sept transformations, du noir de base à l'instinct ultime (et la crinière du niveau 3, jusqu'au bas du dos).",
    styles: GUERRIER,
    forme3d: (vx, s) => {
      const [sombre, base, clair] = s.c;
      const teinte = (x, y, z) => (mod(x * 7 + y * 3 + z * 5, 11) === 0 ? clair : mod(x + y * 2 + z, 7) === 0 ? sombre : base);
      // toute la tête est couverte : plus aucun cheveu du skin ne dépasse
      calotte(vx, teinte, s.long ? 0 : 3, s.long ? -1 : 1);
      // le front : une frange en pointes qui tombe sur les tempes
      for (let u = 0; u < 8; u++) vx.mettre(X(u), Y(0), 4, teinte(u, 7, 4));
      for (const u of [0, 1, 2, 4, 5, 7]) vx.mettre(X(u), Y(1), 4, teinte(u, 6, 4));
      for (const u of [0, 7]) vx.mettre(X(u), Y(2), 4, base);
      const coul = (t, x, y, z) => (t > 0.72 ? clair : t < 0.12 ? sombre : teinte(x, y, z));
      // les grandes pointes dressées (moins hautes au niveau 3 : la crinière part derrière)
      const pointes = s.long
        ? [[[0, 8, 0], [0, 12, -2], 1.8], [[-3, 8, -1], [-5, 11, -3], 1.5], [[3, 8, -1], [5, 11, -3], 1.5]]
        : [
            [[0, 9, 0], [0, 16, -2], 2.3],
            [[-3, 9, 0], [-7, 15, -1], 2],
            [[3, 9, 0], [7, 15, -1], 2],
            [[-2, 9, -3], [-5, 15, -7], 2],
            [[2, 9, -3], [5, 15, -7], 2],
            [[0, 6, -6], [0, 9, -11], 1.9],
            [[-6, 6, -1], [-10, 8, -2], 1.6],
            [[5, 6, -1], [9, 8, -2], 1.6],
            [[0, 9, 3], [0, 13, 6], 1.7],
          ];
      for (const [a, b, r] of pointes) cone(vx, a, b, r, 0.3, coul);
      // trois mèches de la frange, devant le front
      for (const [x, l] of [[-3, 2.6], [-1, 2], [2, 2.8]]) cone(vx, [x, 8, 5], [x + 0.3, 8 - l, 6], 0.9, 0.3, coul);
      // niveau 3 : la crinière épaisse qui tombe jusqu'au bas du dos
      if (s.long) {
        for (let t = 0; t <= 1; t += 0.02) {
          const y = Math.round(7 - t * 20);
          const z = Math.round(-6 - Math.sin(t * Math.PI) * 1.3);
          const r = 5.4 - t * 3.2;
          for (let x = Math.floor(-r); x < Math.ceil(r); x++) {
            if (Math.abs(x + 0.5) > r) continue;
            const bordure = Math.abs(x + 0.5) > r - 1.2;
            for (let k = 0; k < (t < 0.5 ? 3 : 2); k++) vx.mettre(x, y, z - k, bordure ? sombre : t < 0.12 ? clair : teinte(x, y, z - k));
          }
        }
        for (const x of [-2, 0, 2]) cone(vx, [x, -13, -6], [x * 1.3, -16, -7], 1, 0.3, coul);
        for (const sx of [-1, 1]) cone(vx, [sx * 5, 6, -2], [sx * 6, -2, -4], 1.5, 0.4, coul);
      }
      // de vraies mèches sur le dessus du crâne et dans le dos
      vraiesMeches(vx, [sombre, base, clair], { dosZ: s.long ? -6 : -5 });
      // niveau 2 : des éclairs qui crépitent autour de la tête
      if (s.eclairs) for (const [x, y, z] of [[-8, 10, 0], [-7, 9, 0], [-8, 8, 0], [-7, 7, 1], [7, 11, -1], [8, 10, -1], [7, 9, -1], [8, 8, 0], [-3, 16, -2], [-2, 15, -2], [-3, 14, -2]]) vx.mettre(x, y, z, s.eclairs);
      // instinct ultime : une lueur argentée au bout des pointes
      if (s.aura) for (const [x, y, z] of [[0, 17, -2], [-7, 16, -1], [7, 16, -1], [-5, 16, -8], [5, 16, -8]]) vx.mettre(x, y, z, s.aura);
    },
  };

  return { chapeaux: [superGuerrier], masques: [hommeFer, herosAraignee], remplace: ["homme-fer", "heros-araignee", "super-guerrier"], C };
};
