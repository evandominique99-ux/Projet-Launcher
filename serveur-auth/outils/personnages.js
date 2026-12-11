// Les grands personnages (hommages, sans nom ni logo) : la coiffure du super guerrier, le masque du
// héros araignée, le casque du seigneur sombre, le visage du clown fou et le masque du chevalier noir.
//
// Chacun a ses STYLES dessinés à la main (comme les styles d'une tenue) : une palette, et parfois
// une autre forme (les cheveux longs du niveau 3, les éclairs du niveau 2). Le premier style est
// celui par défaut.
//   dessin(f, u, v, s) : le calque de la tête du skin (comme les autres masques), pour le style s
//   relief(vx, s)      : ce qui sort de la tête, en voxels (voir modeles-3d.js), pour le style s
// Repère du relief : x de -4 (droite du joueur) à 4, y de 0 (cou) à 8 (dessus), z de -4 (nuque) à
// 4 (visage) ; la coque du dessin est à 1 px autour (x -5 / 4, y 8, z -5 / 4), devant elle : z = 5.
"use strict";

module.exports = ({ C, bruit }) => {
  const flanc = (f) => f === "droite" || f === "gauche";
  /** Sur un côté de la tête : 0 près du visage, 7 contre la nuque. */
  const versNuque = (f, u) => (f === "droite" ? 7 - u : u);

  /** Une mèche (ou une pointe) : un cône de voxels depuis p dans la direction d. */
  function pique(vx, [px, py, pz], [dx, dy, dz], long, r0, couleur) {
    const n = Math.hypot(dx, dy, dz) || 1;
    const [ux, uy, uz] = [dx / n, dy / n, dz / n];
    for (let t = 0; t <= long; t += 0.4) {
      const r = r0 * (1 - t / long) + 0.3;
      const cx = px + ux * t;
      const cy = py + uy * t;
      const cz = pz + uz * t;
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
          for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++)
            if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz) <= r && !vx.a(x, y, z)) vx.mettre(x, y, z, couleur(t / long, y + 0.5 - cy));
    }
  }

  // ───────────────────────── La coiffure du super guerrier ─────────────────────────
  const GUERRIER = [
    { id: "dore", nom: "Super guerrier", c: ["#D99A0B", "#FFD43B", "#FFF3A0"] },
    { id: "base", nom: "Forme de base", c: ["#08080C", "#1A1A22", "#34343F"] },
    { id: "niveau-2", nom: "Niveau 2", acces: "jetons", c: ["#E0A010", "#FFE04D", "#FFFBD0"], eclairs: "#BFE9FF" },
    { id: "niveau-3", nom: "Niveau 3", acces: "vote", c: ["#D08C08", "#FFD033", "#FFF0A0"], long: true },
    { id: "divin", nom: "Divin", acces: "jetons", c: ["#8E0E2C", "#E0245E", "#FF8AA8"] },
    { id: "divin-bleu", nom: "Divin bleu", acces: "jetons", fois: 2, c: ["#0D5FA3", "#38B6FF", "#C2F0FF"] },
    { id: "instinct", nom: "Instinct ultime", acces: "vote", c: ["#767E99", "#C9CFE0", "#F7F8FF"], aura: "#B9A8FF" },
  ];
  const meche = (s, a, b) => {
    const k = bruit(a, b, 88);
    return C(k > 0.72 ? s.c[2] : k < 0.18 ? s.c[0] : s.c[1]);
  };
  const superGuerrier = {
    id: "super-guerrier", nom: "Cheveux du super guerrier", rarete: "mythique", acces: "loterie", categorie: "Clins d'œil",
    description: "Des mèches dressées par la colère, et une aura qui ne trompe pas. Sept transformations, du noir de base à l'instinct ultime.",
    styles: GUERRIER,
    dessin: (f, u, v, s) => {
      if (f === "dessous") return null;
      if (f === "dessus") return meche(s, u, v);
      if (f === "arriere") return s.long || v <= 6 || u % 2 === 0 ? meche(s, u, v + 9) : null;
      if (f === "devant") {
        // la frange : des mèches qui tombent sur le front, les tempes jusqu'aux yeux
        if (v === 0) return meche(s, u, 30);
        if (v === 1 && u !== 3) return meche(s, u, 31);
        if (v === 2 && (u <= 1 || u >= 6 || u === 4)) return meche(s, u, 32);
        if (v === 3 && (u === 0 || u === 7)) return meche(s, u, 33);
        return null;
      }
      // les côtés : les tempes devant, plus bas vers la nuque
      const n = versNuque(f, u);
      return v <= (s.long ? 7 : n >= 4 ? 5 : 3) ? meche(s, u, v + (f === "droite" ? 40 : 50)) : null;
    },
    relief: (vx, s) => {
      const coul = (t, dessous) => (dessous < -0.4 ? s.c[0] : t > 0.72 ? s.c[2] : s.c[1]);
      // les grandes pointes dressées
      const pointes = s.long
        ? [[[0, 8, 0], [0, 1, -0.3], 4, 1.8], [[-3, 8, -1], [-0.5, 1, -0.4], 3.5, 1.5], [[3, 8, -1], [0.5, 1, -0.4], 3.5, 1.5]]
        : [
            [[0, 8, 0], [0, 1, -0.25], 7.5, 2.3],
            [[-3, 8, 0], [-0.55, 1, -0.15], 6.5, 2],
            [[3, 8, 0], [0.55, 1, -0.15], 6.5, 2],
            [[-2, 8, -3], [-0.4, 0.95, -0.6], 6.5, 2],
            [[2, 8, -3], [0.4, 0.95, -0.6], 6.5, 2],
            [[0, 6, -5], [0, 0.35, -1], 5, 1.9],
            [[-5, 6, -1], [-1, 0.55, -0.25], 4.5, 1.6],
            [[5, 6, -1], [1, 0.55, -0.25], 4.5, 1.6],
            [[0, 8, 3], [0, 1, 0.45], 5, 1.8],
          ];
      for (const [p, d, l, r] of pointes) pique(vx, p, d, l, r, coul);
      // les mèches de la frange, devant le front
      for (const [x, l] of [[-3, 3], [-1, 2.5], [2, 3.2]]) pique(vx, [x, 8, 5], [0.1, -1, 0.35], l, 0.9, coul);
      // niveau 3 : la longue crinière jusqu'au bas du dos
      if (s.long) {
        // une crinière large et épaisse qui part du haut du crâne et tombe jusqu'au bas du dos
        for (let t = 0; t <= 1; t += 0.02) {
          const y = Math.round(8 - t * 21);
          const z = Math.round(-5 - Math.sin(t * Math.PI) * 1.2);
          const r = 5.2 - t * 3.4;
          const ep = t < 0.5 ? 3 : 2;
          for (let x = Math.floor(-r); x < Math.ceil(r); x++) {
            if (Math.abs(x + 0.5) > r) continue;
            const bordure = Math.abs(x + 0.5) > r - 1.2;
            for (let k = 0; k < ep; k++) vx.mettre(x, y, z - k, bordure || ((x + 40 + y) % 4 === 0 && k === ep - 1) ? s.c[0] : t < 0.15 ? s.c[2] : s.c[1]);
          }
        }
        // les pointes du bout de la crinière
        for (const x of [-2, 0, 2]) pique(vx, [x, -13, -5], [x * 0.2, -1, -0.2], 2.5, 1, coul);
        for (const sx of [-1, 1]) pique(vx, [sx * 5, 5, -2], [sx * 0.4, -1, -0.5], 7, 1.5, coul);
      }
      // niveau 2 : des éclairs qui crépitent autour de la tête
      if (s.eclairs) {
        const zigzag = [[-7, 10, 0], [-6, 9, 0], [-7, 8, 0], [-6, 7, 1], [-7, 6, 1], [6, 11, -1], [7, 10, -1], [6, 9, -1], [7, 8, 0], [-3, 15, -2], [-2, 14, -2], [-3, 13, -2], [4, 3, 2], [5, 2, 2], [4, 1, 2]];
        for (const [x, y, z] of zigzag) vx.mettre(x, y, z, s.eclairs);
      }
      // instinct ultime : une lueur argentée au bout des pointes
      if (s.aura) for (const [x, y, z] of [[0, 16, -2], [-6, 14, -1], [6, 14, -1], [-4, 14, -7], [4, 14, -7]]) vx.mettre(x, y, z, s.aura);
    },
  };

  // ───────────────────────── Le masque du héros araignée ─────────────────────────
  const ARAIGNEE = [
    { id: "classique", nom: "Classique", fond: "#D41F2A", toile: "#5E0A10", oeil: "#F7F7F7", bord: "#141414" },
    { id: "symbiote", nom: "Symbiote", acces: "jetons", fond: "#111116", toile: "#2B2B38", oeil: "#FFFFFF", bord: "#000000" },
    { id: "nuit", nom: "Fils de la nuit", acces: "jetons", fond: "#141418", toile: "#C4151D", oeil: "#FFFFFF", bord: "#C4151D" },
    { id: "futur", nom: "Futur", fond: "#1B2A6B", toile: "#0E1540", oeil: "#E8231F", bord: "#0B0B12" },
    { id: "fer", nom: "Araignée de fer", acces: "vote", fond: "#B3121B", toile: "#E8B738", oeil: "#FFFFFF", bord: "#7A5A10" },
    { id: "spectre", nom: "Spectre", acces: "jetons", fond: "#F2F2F6", toile: "#9AA3B5", oeil: "#BFF6FF", bord: "#E2307A" },
    { id: "noir", nom: "Détective", fond: "#2B2B2B", toile: "#1A1A1A", oeil: "#6E7780", bord: "#111111" },
  ];
  // les grands yeux en amande : 2 × 2 et une pointe vers le nez
  const OEIL_ARAIGNEE = new Set(["1,2", "2,2", "1,3", "2,3", "2,4", "5,2", "6,2", "5,3", "6,3", "5,4"]);
  const BORD_ARAIGNEE = new Set(["1,1", "2,1", "0,2", "0,3", "1,4", "3,3", "3,4", "2,5", "5,1", "6,1", "7,2", "7,3", "6,4", "4,3", "4,4", "5,5"]);
  // une vraie toile sur chaque face : les rayons (diagonales et croix) et un anneau
  const toileAraignee = (u, v) => {
    const anneau = Math.max(Math.abs(u - 3.5), Math.abs(v - 3.5));
    return u === v || u + v === 7 || anneau === 2.5 || ((u === 3 || v === 3) && anneau > 2.5);
  };
  const herosAraignee = {
    id: "heros-araignee", nom: "Masque du héros araignée", rarete: "epique", acces: "points", categorie: "Super-héros",
    description: "Toute la tête tissée de toiles, et de grands yeux en amande. Ton sens d'araignée frétille, en sept styles.",
    styles: ARAIGNEE,
    dessin: (f, u, v, s) => {
      if (f === "dessous") return null;
      if (f === "devant") {
        if (OEIL_ARAIGNEE.has(`${u},${v}`)) return C(s.oeil);
        if (BORD_ARAIGNEE.has(`${u},${v}`)) return C(s.bord);
      }
      return toileAraignee(u, v) ? C(s.toile) : C(s.fond);
    },
    relief: (vx, s) => {
      // les yeux et leur cadre, en relief sur le visage
      for (const k of OEIL_ARAIGNEE) {
        const [u, v] = k.split(",").map(Number);
        vx.mettre(-4 + u, 7 - v, 5, s.oeil);
      }
      for (const k of BORD_ARAIGNEE) {
        const [u, v] = k.split(",").map(Number);
        vx.mettre(-4 + u, 7 - v, 5, s.bord);
      }
      // le col du masque, rentré dans le cou
      vx.bord(-1, 5, 1, s.fond, 1);
    },
  };

  // ───────────────────────── Le casque du seigneur sombre ─────────────────────────
  const SOMBRE = [
    { id: "seigneur", nom: "Seigneur sombre", casque: "#0B0B0E", reflet: "#2C2C34", oeil: "#1F1F26", grille: ["#8A8A94", "#3A3A42"] },
    { id: "chrome", nom: "Chrome", acces: "jetons", casque: "#8E949E", reflet: "#E6EAF0", oeil: "#2A2D33", grille: ["#C9CED6", "#5E6168"] },
    { id: "sith", nom: "Rouge sith", acces: "jetons", casque: "#5A0A12", reflet: "#B3121B", oeil: "#0B0B0E", grille: ["#C9CED6", "#2A0408"] },
    { id: "inquisiteur", nom: "Inquisiteur", casque: "#4A4D55", reflet: "#8A8F99", oeil: "#E01B24", grille: ["#B0B4BC", "#2A2C30"] },
    { id: "dore", nom: "Empereur doré", acces: "vote", casque: "#B8862B", reflet: "#FFE08A", oeil: "#2A1A05", grille: ["#FFF3C4", "#6E4A10"] },
    { id: "spectre", nom: "Spectre de la Force", acces: "jetons", fois: 2, casque: "#5F86E6", reflet: "#CFE0FF", oeil: "#EAF2FF", grille: ["#EAF2FF", "#3A5AB0"] },
  ];
  const seigneurSombre = {
    id: "seigneur-sombre", nom: "Casque du seigneur sombre", rarete: "mythique", acces: "loterie", categorie: "Films",
    description: "Le dôme évasé, les grands yeux et la grille de la respiration qui fait trembler la galaxie. Je suis… ton cosmétique.",
    styles: SOMBRE,
    dessin: (f, u, v, s) => {
      if (f === "dessous") return null;
      const brillant = (a, b) => ((a + b) % 7 === 0 ? C(s.reflet) : C(s.casque));
      if (f === "devant") {
        if ((v === 3 || v === 4) && ((u >= 1 && u <= 2) || (u >= 5 && u <= 6))) return C(s.oeil);
        if (v >= 5 && u >= 2 && u <= 5) return (u + v) % 2 === 0 ? C(s.grille[0]) : C(s.grille[1]);
        if (v === 2 && u >= 1 && u <= 6) return C(s.reflet);
      }
      return brillant(u, v);
    },
    relief: (vx, s) => {
      const brillant = (x, z) => ((x + z) % 5 === 0 ? s.reflet : s.casque);
      // le dôme, plus haut au milieu
      vx.rond(9, 3.6, brillant, 1);
      vx.boite(-1, 9, -4, 1, 10, 4, s.reflet);
      // l'évasement du casque, tout autour sauf devant, de plus en plus large vers le bas
      for (const [y, r] of [[3, 6], [1, 6], [-1, 7]]) {
        vx.bord(y, r, 1, brillant, 2);
        vx.enlever(-8, y, 5, 8, y + 2, 9);
      }
      // les yeux, le nez, les joues et la grille triangulaire de la bouche
      vx.boite(-3, 3, 5, -1, 5, 6, s.oeil);
      vx.boite(1, 3, 5, 3, 5, 6, s.oeil);
      vx.boite(-1, 2, 5, 1, 5, 6, s.reflet);
      for (const [y, a] of [[-1, 3], [0, 3], [1, 2], [2, 1]])
        for (let x = -a; x < a; x++) vx.mettre(x, y, 5, (x + y) % 2 ? s.grille[0] : s.grille[1]);
      vx.boite(-1, -1, 6, 1, 1, 7, s.grille[1]);
      vx.boite(-4, 0, 5, -3, 2, 6, s.grille[0]);
      vx.boite(3, 0, 5, 4, 2, 6, s.grille[0]);
    },
  };

  // ───────────────────────── Le visage du clown fou ─────────────────────────
  const CLOWN = [
    { id: "classique", nom: "Classique", peau: "#F1EEE8", cheveux: ["#1E6B2A", "#2E8B3A", "#53B85F"], bouche: "#C4151D", yeux: "#1A1A22" },
    { id: "cicatrices", nom: "Cicatrices", peau: "#E2DCD0", cheveux: ["#3E5426", "#5C7A3A", "#7C9A52"], bouche: "#9E1B1B", yeux: "#151515", cicatrices: true },
    { id: "escalier", nom: "Les escaliers", acces: "jetons", peau: "#F4EFE9", cheveux: ["#245E3A", "#3C8F5A", "#6FB585"], bouche: "#D0222B", yeux: "#2E6FD8", losanges: true },
    { id: "tatoue", nom: "Tatoué", acces: "jetons", peau: "#F7F5F2", cheveux: ["#0E9A50", "#1FC46E", "#7CF0AE"], bouche: "#B3121B", yeux: "#3A2050", dents: "#C9CED6" },
    { id: "violet", nom: "Prince violet", acces: "vote", peau: "#EDE7F3", cheveux: ["#3A1466", "#6A1B9A", "#9C4DCC"], bouche: "#E01B5A", yeux: "#2A0E40" },
  ];
  const clownFou = {
    id: "clown-fou", nom: "Visage du clown fou", rarete: "epique", acces: "points", categorie: "Super-héros",
    description: "Toute la tête : teint blanc, cheveux plaqués en arrière et un sourire rouge trop grand. Pourquoi tant de sérieux ?",
    styles: CLOWN,
    dessin: (f, u, v, s) => {
      if (f === "dessous") return null;
      const cheveu = (a, b) => C(s.cheveux[bruit(a, b, 212) > 0.7 ? 2 : bruit(a, b, 213) < 0.25 ? 0 : 1]);
      const peau = (a, b) => (s.cicatrices && bruit(a, b, 214) > 0.8 ? C("#CFC6B6") : C(s.peau));
      if (f === "dessus") return cheveu(u, v);
      if (f === "arriere") return v <= 5 ? cheveu(u, v + 9) : peau(u, v);
      if (flanc(f)) {
        const n = versNuque(f, u);
        if (v <= 1 || (n >= 3 && v <= 5)) return cheveu(u, v + 20);
        if (s.cicatrices && n <= 1 && v === 5) return C("#7A1010");
        return peau(u, v);
      }
      // le visage
      if (v === 0 || (v === 1 && (u <= 1 || u >= 6))) return cheveu(u, 30 + v);
      if (s.losanges && ((u === 1 || u === 6) && v >= 2 && v <= 5)) return C(s.yeux);
      if (v === 3 && (u === 1 || u === 2 || u === 5 || u === 6)) return C(s.yeux);
      if (v === 4 && (u === 1 || u === 6)) return C(s.yeux);
      if (v === 4 && (u === 2 || u === 5)) return C("#1E1E1E");
      if (s.cicatrices && v === 2 && (u === 1 || u === 2 || u === 5 || u === 6)) return C(s.yeux);
      if (v === 6 && u >= 1 && u <= 6) return s.dents && (u === 3 || u === 4) ? C(s.dents) : C(s.bouche);
      if (v === 5 && (u === 0 || u === 7)) return C(s.bouche);
      if (s.cicatrices && v === 6 && (u === 0 || u === 7)) return C("#7A1010");
      return peau(u, v);
    },
    relief: (vx, s) => {
      const mod = (a, n) => ((a % n) + n) % n;
      const cheveu = (x, z) => s.cheveux[mod(x * 7 + z * 3, 5) === 0 ? 2 : mod(x + z, 3) === 0 ? 0 : 1];
      // les cheveux plaqués en arrière, avec du volume sur le dessus et sur la nuque
      vx.boite(-4, 9, -5, 4, 10, 3, (x, y, z) => cheveu(x, z));
      vx.boite(-3, 10, -5, 3, 11, 1, (x, y, z) => cheveu(x, z + 1));
      vx.boite(-5, 3, -6, 5, 9, -5, (x, y) => cheveu(x, y));
      // la mèche qui retombe sur le front, et les boucles au-dessus des oreilles
      vx.boite(-3, 8, 5, 0, 9, 6, s.cheveux[2]);
      vx.boite(-2, 7, 5, -1, 8, 6, s.cheveux[1]);
      for (const x of [-6, 5]) vx.boite(x, 5, -4, x + 1, 9, 0, (a, y, z) => cheveu(y, z));
      // les coins du sourire, un peu en relief
      vx.mettre(-4, 2, 5, s.bouche);
      vx.mettre(3, 2, 5, s.bouche);
    },
  };

  // ───────────────────────── Le masque du chevalier noir ─────────────────────────
  const CHEVALIER = [
    { id: "nuit", nom: "Nuit", masque: "#1C1C22", reflet: "#33333F", oeil: "#F4F4F4" },
    { id: "acier", nom: "Bleu acier", masque: "#24345E", reflet: "#3C5088", oeil: "#FFFFFF" },
    { id: "retro", nom: "Années 60", acces: "jetons", masque: "#3A4A8F", reflet: "#5266B0", oeil: null, sourcils: "#141414" },
    { id: "armure", nom: "Armure", acces: "jetons", fois: 2, masque: "#2A2D33", reflet: "#5A616C", oeil: "#9FE7FF", coutures: "#141518" },
    { id: "futur", nom: "Futur", acces: "jetons", masque: "#0A0A0A", reflet: "#1E1E22", oeil: "#FFFFFF", liseret: "#C4151D" },
    { id: "neige", nom: "Neige", masque: "#E8EEF6", reflet: "#C5D0DE", oeil: "#7FD8FF" },
    { id: "or", nom: "Or", acces: "vote", masque: "#B8862B", reflet: "#FFE08A", oeil: "#FFFFFF" },
    { id: "arc-en-ciel", nom: "Arc-en-ciel", acces: "vote", masque: "#E53935", reflet: "#FFFFFF", oeil: "#FFFFFF", bandes: ["#E53935", "#FB8C00", "#FDD835", "#43A047", "#1E88E5", "#8E24AA"] },
  ];
  const chevalierNoir = {
    id: "chevalier-noir", nom: "Masque du chevalier noir", rarete: "legendaire", acces: "points", categorie: "Super-héros",
    description: "La cagoule aux oreilles pointues du justicier qui veille sur la ville la nuit. Huit styles, de la nuit noire à l'arc-en-ciel.",
    styles: CHEVALIER,
    dessin: (f, u, v, s) => {
      if (f === "dessous") return null;
      const tissu = (a, b) => {
        if (s.bandes) return C(s.bandes[Math.floor(b / 1.4) % s.bandes.length]);
        if (s.coutures && (a % 4 === 0 || b % 4 === 0)) return C(s.coutures);
        return bruit(a, b, 230) > 0.82 ? C(s.reflet) : C(s.masque);
      };
      if (f === "devant") {
        // le bas du visage reste découvert : la bouche et le menton du joueur
        if (v >= 5 && u >= 2 && u <= 5) return null;
        if (v >= 6 && u >= 1 && u <= 6) return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return s.oeil ? C(s.oeil) : null;
        if (s.sourcils && v === 3 && (u === 1 || u === 2 || u === 5 || u === 6)) return C(s.sourcils);
        if (s.liseret && v === 3 && (u === 0 || u === 3 || u === 4 || u === 7)) return C(s.liseret);
        return tissu(u, v);
      }
      if (flanc(f) && v >= 6 && versNuque(f, u) <= 1) return null;
      return tissu(u + (f === "arriere" ? 8 : 0), v);
    },
    relief: (vx, s) => {
      const c = (y) => (s.bandes ? s.bandes[Math.max(0, 7 - y) % s.bandes.length] : s.masque);
      // les oreilles pointues
      for (const [x0, dx] of [[-4, 1], [3, -1]]) {
        vx.boite(Math.min(x0, x0 + dx), 9, -1, Math.max(x0, x0 + dx) + 1, 11, 1, c(9));
        vx.boite(x0, 11, -1, x0 + 1, 13, 0, c(11));
      }
      // l'arcade sourcilière et le nez, en relief au-dessus des yeux
      vx.boite(-4, 4, 5, 4, 5, 6, (x) => (Math.abs(x + 0.5) < 1 ? c(4) : s.reflet));
      vx.boite(-1, 2, 5, 1, 4, 6, c(3));
      if (s.liseret) for (const x of [-4, 3]) vx.mettre(x, 4, 6, s.liseret);
    },
  };

  return { chapeaux: [superGuerrier], masques: [herosAraignee, seigneurSombre, clownFou, chevalierNoir] };
};
