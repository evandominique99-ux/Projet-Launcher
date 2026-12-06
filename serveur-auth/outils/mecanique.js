// L'atelier mécanique : roues dentées, hélices, moulins, vapeur et cuivre, en hommage aux mods de
// machines du jeu (aucun nom de mod, aucun logo). Tout est décrit en 3D (forme3d(vx, s)), comme
// dans nouveautes.js : le générateur en déduit le dessin du skin pour le jeu sans mod.
// Repères : tête x -4..4, y 0..8, z -4..4 (visage vers +z), coque du calque à 1 px ;
// corps x -4..4, y 0..12, z -2..2 (dos à z ≤ -3).
"use strict";

const { tube } = require("./armes");

/** Les matières de l'atelier, une par style : clair, moyen, sombre (le grain des pièces). */
const MATIERES = {
  andesite: ["#B4BAB6", "#8E9491", "#5E6361"],
  laiton: ["#FFE08A", "#E3B341", "#9C6E1E"],
  cuivre: ["#F4A372", "#D2713F", "#8A4122"],
  oxyde: ["#9FE3C8", "#4FA88E", "#2C6B5A"],
  brasier: ["#FFE45C", "#FF7A1A", "#7A1A0A"],
};
/** Les styles des pièces de l'atelier : du plus courant au plus rare (le Brasier : palier de vote). */
const STYLES_MATIERE = [
  { id: "andesite", nom: "Andésite" },
  { id: "laiton", nom: "Laiton" },
  { id: "cuivre", nom: "Cuivre", acces: "jetons" },
  { id: "oxyde", nom: "Cuivre oxydé", acces: "jetons", fois: 2 },
  { id: "brasier", nom: "Brasier", acces: "vote", famille: "brasier" },
];
const matiere = (s, defaut = "andesite") => MATIERES[(s && s.id) in MATIERES ? s.id : defaut];
// le bois des caisses et des moulins
const BOIS = ["#C08A4E", "#8A5A2B", "#5C3A1A"];

/** Une roue dentée dans un plan : pose(a, b, k) → [x, y, z] (k : l'épaisseur). Centre (ca, cb),
 *  rayon r (sans les dents), `dents` dents ; les grandes roues sont ajourées (4 rayons). */
function engrenage(vx, pose, [ca, cb], r, dents, ep, m, axe = "#3A3F45") {
  const [clair, moyen, sombre] = m;
  for (let a = Math.floor(ca - r - 2); a <= Math.ceil(ca + r + 2); a++)
    for (let b = Math.floor(cb - r - 2); b <= Math.ceil(cb + r + 2); b++) {
      const dx = a + 0.5 - ca;
      const dy = b + 0.5 - cb;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const dent = Math.cos(ang * dents) > 0.1;
      if (d > (dent ? r + 1.3 : r)) continue;
      let c;
      if (d <= 0.9) c = axe;
      else if (d <= 1.9) c = sombre;
      else if (d > r - 0.2) c = clair; // les dents
      else if (d > r - 1.3) c = moyen; // la jante
      else if (r < 4.5 || Math.abs(Math.sin(ang * 2)) < 0.3) c = moyen; // les rayons (petites roues : pleines)
      else c = null;
      if (c) for (let k = 0; k < ep; k++) vx.mettre(...pose(a, b, k), k === 0 && c === moyen ? sombre : c);
    }
}
/** Un disque vertical dans le plan (x, y) du dos, à partir de z0 vers l'arrière. */
const dansLeDos = (z0) => (a, b, k) => [a, b, z0 - k];
/** Les bretelles d'un sac à dos, devant et sur les épaules. */
function bretelles(vx, c) {
  for (const x of [-3, 2]) {
    for (let y = 1; y <= 11; y++) vx.mettre(x, y, 2, c);
    for (let z = -2; z <= 2; z++) vx.mettre(x, 12, z, c);
  }
}
/** La coque autour de la tête : le dessus, et les côtés de y = bas à 7. */
function calotte(vx, c, bas = 6) {
  const col = (x, y, z) => (typeof c === "function" ? c(x, y, z) : c);
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, 8, z, col(x, 8, z));
  for (let y = bas; y <= 7; y++) {
    for (let x = -5; x <= 4; x++) vx.mettre(x, y, -5, col(x, y, -5)), vx.mettre(x, y, 4, col(x, y, 4));
    for (let z = -5; z <= 4; z++) vx.mettre(-5, y, z, col(-5, y, z)), vx.mettre(4, y, z, col(4, y, z));
  }
}
/** Une boule (ou un ovale, `ey` : l'étirement en hauteur), couleur selon la position. */
function boule(vx, [cx, cy, cz], r, ey, c) {
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
    for (let y = Math.floor(cy - r * ey); y <= Math.ceil(cy + r * ey); y++)
      for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
        const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) / ey, z + 0.5 - cz);
        if (d <= r && d > r - 1.6) vx.mettre(x, y, z, c(x, y, z));
      }
}

module.exports = () => {
  const avecMatieres = { styles: STYLES_MATIERE };

  // ───────────────────────── Chapeaux ─────────────────────────
  const chapeaux = [
    {
      id: "couronne-dentee", nom: "Couronne dentée", rarete: "epique", acces: "points", categorie: "Create",
      description: "Une grande roue dentée posée autour de la tête comme une couronne. Elle n'attend qu'un arbre pour tourner.",
      ...avecMatieres,
      forme3d: (vx, s) => {
        const [clair, moyen, sombre] = matiere(s);
        for (let x = -8; x <= 7; x++)
          for (let z = -8; z <= 7; z++) {
            const d = Math.hypot(x + 0.5, z + 0.5);
            const dent = Math.cos(Math.atan2(z + 0.5, x + 0.5) * 12) > 0.1;
            if (d < 5.1 || d > (dent ? 7.6 : 6.4)) continue;
            vx.mettre(x, 8, z, d > 6.3 ? clair : sombre);
            vx.mettre(x, 9, z, d > 6.3 ? clair : moyen);
          }
        // les vis du moyeu, sur la coque
        for (let x = -5; x <= 4; x++) vx.mettre(x, 7, -5, sombre), vx.mettre(x, 7, 4, sombre);
        for (let z = -5; z <= 4; z++) vx.mettre(-5, 7, z, sombre), vx.mettre(4, 7, z, sombre);
      },
    },
    {
      id: "haut-de-forme-engrenages", nom: "Haut-de-forme de l'inventeur", rarete: "legendaire", acces: "points", categorie: "Create",
      description: "Un chapeau haut de forme, son ruban de métal et deux roues dentées qui s'engrènent sur le côté. Très distingué, un peu bruyant.",
      ...avecMatieres,
      forme3d: (vx, s) => {
        const m = matiere(s, "laiton");
        vx.rond(8, 6.6, (x, z) => ((x + z) % 3 ? "#2A2A30" : "#24242A"), 1, 0, 0);
        vx.boite(-4, 9, -4, 4, 16, 4, (x, y) => (y === 10 || y === 11 ? m[1] : y === 15 ? "#24242A" : "#2E2E36"));
        // les deux roues sur le côté droit du chapeau (plan y, z en x = 4)
        engrenage(vx, (a, b, k) => [4 + k, b, a], [-0.5, 12.5], 3, 8, 2, m);
        engrenage(vx, (a, b, k) => [4 + k, b, a], [3.4, 9.2], 1.8, 6, 1, m);
        // et des lunettes posées sur le ruban
        for (const x of [-3, 1]) vx.boite(x, 10, 4, x + 2, 12, 5, m[0]);
        vx.boite(-1, 10, 4, 1, 11, 5, m[2]);
      },
    },
    {
      id: "montgolfiere", nom: "Montgolfière de poche", rarete: "legendaire", acces: "points", categorie: "Create",
      description: "Une nacelle en osier sur la tête, et son ballon rayé qui flotte au-dessus, brûleur allumé. Prochain arrêt : les nuages.",
      styles: [
        { id: "fete", nom: "Jour de fête" },
        { id: "ciel", nom: "Ciel d'été" },
        { id: "nuit", nom: "Vol de nuit", acces: "jetons" },
        { id: "royal", nom: "Royal", acces: "jetons", fois: 2 },
        { id: "arc-en-ciel", nom: "Arc-en-ciel", acces: "vote" },
      ],
      forme3d: (vx, s) => {
        const BANDES = {
          fete: ["#E53935", "#FFF3E0"],
          ciel: ["#4FC3F7", "#FFFFFF"],
          nuit: ["#1A237E", "#FFD54F"],
          royal: ["#6A1B9A", "#FFD54F"],
        };
        const ARC = ["#E53935", "#FB8C00", "#FDD835", "#43A047", "#1E88E5", "#8E24AA"];
        const bande = (x, z) => {
          const ang = Math.atan2(z + 0.5, x + 0.5);
          const i = Math.floor(((ang + Math.PI) / (2 * Math.PI)) * 12) % 12;
          return s && s.id === "arc-en-ciel" ? ARC[i % 6] : (BANDES[s && s.id] || BANDES.fete)[i % 2];
        };
        // la nacelle : un panier d'osier autour du haut de la tête
        const osier = (x, y, z) => ((x + y + z) % 2 ? "#B8864B" : "#8D6235");
        calotte(vx, osier, 6);
        for (let x = -5; x <= 4; x++) vx.mettre(x, 9, -5, "#6B4423"), vx.mettre(x, 9, 4, "#6B4423");
        for (let z = -5; z <= 4; z++) vx.mettre(-5, 9, z, "#6B4423"), vx.mettre(4, 9, z, "#6B4423");
        // le brûleur et sa flamme
        vx.boite(-1, 9, -1, 1, 11, 1, "#5E6361");
        vx.boite(-1, 11, -1, 1, 12, 1, "#FF9800");
        vx.mettre(-1, 12, -1, "#FFE45C");
        // les cordes, des coins de la nacelle au ballon
        for (const [x, z] of [[-5, -5], [4, -5], [-5, 4], [4, 4]]) tube(vx, [x + 0.5, 9.5, z + 0.5], [x * 0.7 + 0.5, 13.5, z * 0.7 + 0.5], 0.1, 0.1, () => "#5C3A1A");
        // le ballon : une poire rayée (assez bas pour rester dans la portée d'Horizon)
        boule(vx, [0, 18, 0], 5.6, 1.05, (x, y, z) => (y < 13.5 ? "#5C3A1A" : bande(x, z)));
        vx.rond(23, 2, s && s.id === "arc-en-ciel" ? "#FFFFFF" : bande(0, 3), 1, 0, 0);
      },
    },
    {
      id: "casquette-helice", nom: "Casquette à hélice", rarete: "rare", acces: "points", categorie: "Create",
      description: "Une casquette à deux couleurs et son hélice de laiton sur le dessus. Elle ne vole pas, mais elle essaie.",
      styles: [
        { id: "classique", nom: "Classique" },
        { id: "foret", nom: "Forêt" },
        { id: "cuivre", nom: "Cuivre", acces: "jetons" },
        { id: "brasier", nom: "Brasier", acces: "vote", famille: "brasier" },
      ],
      forme3d: (vx, s) => {
        const P = {
          classique: ["#E53935", "#1E88E5", MATIERES.laiton],
          foret: ["#2E7D32", "#F9A825", MATIERES.laiton],
          cuivre: ["#5D4037", "#D2713F", MATIERES.cuivre],
          brasier: ["#3A0D06", "#FF7A1A", MATIERES.brasier],
        }[(s && s.id) || "classique"] || ["#E53935", "#1E88E5", MATIERES.laiton];
        const [a, b, m] = P;
        calotte(vx, (x, y, z) => (Math.floor(Math.atan2(z + 0.5, x + 0.5) / (Math.PI / 4) + 8) % 2 ? a : b), 6);
        vx.boite(-4, 6, 5, 4, 7, 9, a); // la visière
        vx.boite(-1, 9, -1, 1, 11, 1, m[2]);
        for (let i = -6; i <= 5; i++) {
          if (i === -1 || i === 0) continue;
          vx.mettre(i, 11, i < 0 ? 0 : -1, m[i % 2 ? 0 : 1]);
          vx.mettre(i, 11, i < 0 ? -1 : 0, m[1]);
        }
        vx.boite(-1, 11, -1, 1, 12, 1, m[0]);
      },
    },
    {
      id: "scaphandre-cuivre", nom: "Scaphandre de cuivre", rarete: "legendaire", acces: "points", categorie: "Create",
      description: "Le casque de plongée en cuivre riveté, son hublot rond et le tuyau d'air dans le dos. Il couvre toute la tête.",
      visage: true,
      styles: [
        { id: "cuivre", nom: "Cuivre" },
        { id: "laiton", nom: "Laiton" },
        { id: "oxyde", nom: "Cuivre oxydé", acces: "jetons" },
        { id: "andesite", nom: "Andésite", acces: "jetons" },
        { id: "brasier", nom: "Brasier", acces: "vote", famille: "brasier" },
      ],
      forme3d: (vx, s) => {
        const [clair, moyen, sombre] = matiere(s, "cuivre");
        const rivet = (x, y, z) => ((x + y * 3 + z) % 5 === 0 ? clair : moyen);
        // la coque, un cran plus large que la tête
        for (let x = -6; x <= 5; x++)
          for (let y = -1; y <= 9; y++)
            for (let z = -6; z <= 5; z++) {
              const bord = x === -6 || x === 5 || y === 9 || z === -6 || z === 5;
              if (!bord) continue;
              // coins arrondis
              const coin = (x === -6 || x === 5) + (y === 9) + (z === -6 || z === 5);
              if (coin >= 2 && (y === 9 || y === -1)) continue;
              vx.mettre(x, y, z, y <= 0 ? sombre : rivet(x, y, z));
            }
        // le col en laiton
        for (let x = -7; x <= 6; x++) for (let z = -7; z <= 6; z++) if (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) > 6) vx.mettre(x, -1, z, MATIERES.laiton[1]);
        // le hublot rond devant
        for (let x = -4; x <= 3; x++)
          for (let y = 1; y <= 8; y++) {
            const d = Math.hypot(x + 0.5, y - 4.5);
            if (d < 2.8) vx.mettre(x, y, 5, d < 1.2 ? "#B3E5FC" : "#4FC3F7");
            else if (d < 3.8) vx.mettre(x, y, 6, MATIERES.laiton[d < 3.3 ? 1 : 2]);
          }
        // les hublots des côtés
        for (const x of [-7, 6]) vx.boite(x, 3, -1, x + 1, 6, 1, "#4FC3F7");
        // le tuyau d'air
        tube(vx, [-0.5, 5, -6.5], [-0.5, -1, -9], 0.6, 0.6, (t) => (Math.floor(t * 10) % 2 ? "#3A3F45" : "#5E6361"));
      },
    },
  ];

  // ───────────────────────── Masques ─────────────────────────
  const masques = [
    {
      id: "monocle-horloger", nom: "Monocle de l'horloger", rarete: "rare", acces: "points", categorie: "Create",
      description: "Une loupe cerclée vissée sur un œil, sa petite roue dentée pour régler la mise au point et sa chaînette. Pour voir les rouages de près.",
      styles: [{ id: "laiton", nom: "Laiton" }, ...STYLES_MATIERE.filter((x) => x.id !== "laiton")],
      forme3d: (vx, s) => {
        const m = matiere(s, "laiton");
        const [clair, moyen, sombre] = m;
        // la loupe sur l'œil droit, en relief sur deux crans
        for (let x = 0; x <= 4; x++)
          for (let y = 2; y <= 7; y++) {
            const d = Math.hypot(x + 0.5 - 2.5, y + 0.5 - 4.5);
            if (d > 2.6) continue;
            vx.mettre(x, y, 4, d < 1.5 ? "#80DEEA" : moyen);
            if (d >= 1.5) vx.mettre(x, y, 5, d > 2.1 ? sombre : clair);
          }
        vx.mettre(2, 5, 4, "#E0F7FA");
        // la molette de mise au point, sur le côté de la tête
        engrenage(vx, (a, b, k) => [4 + k, b, a], [1.5, 4.5], 1.7, 6, 1, m);
        // la chaînette qui pend jusqu'à l'oreille
        for (const [x, y, z] of [[4, 2, 4], [4, 1, 3], [4, 0, 2], [4, 0, 1], [4, 1, 0]]) vx.mettre(x, y, z + 1, clair);
      },
    },
  ];

  // ───────────────────────── Dans le dos ─────────────────────────
  const ailes = [
    {
      id: "roue-dentee", nom: "Grande roue dentée", rarete: "epique", acces: "points", categorie: "Create",
      description: "Une grande roue dentée et sa petite sœur, engrenées dans ton dos sur leur arbre. Le moteur de toute usine.",
      ...avecMatieres,
      forme3d: (vx, s) => {
        const m = matiere(s);
        engrenage(vx, dansLeDos(-3), [0, 6], 6, 14, 2, m);
        engrenage(vx, dansLeDos(-3), [7.2, 12.4], 2.6, 8, 2, m);
        // l'arbre qui dépasse
        vx.boite(-1, 5, -7, 1, 7, -3, "#3A3F45");
        vx.boite(6, 11, -6, 8, 13, -3, "#3A3F45");
      },
    },
    {
      id: "sac-ingenieur", nom: "Caisse de l'ingénieur", rarete: "rare", acces: "points", categorie: "Create",
      description: "Une caisse en bois cerclée de métal, avec ses rouages à l'air et une manivelle. Il y a sûrement une clé dedans.",
      ...avecMatieres,
      forme3d: (vx, s) => {
        const m = matiere(s);
        bretelles(vx, "#5C3A1A");
        vx.boite(-4, 1, -7, 4, 11, -2, (x, y, z) => (x === -4 || x === 3 || y === 1 || y === 10 ? m[1] : (x + y) % 4 === 0 ? BOIS[2] : y % 3 === 0 ? BOIS[0] : BOIS[1]));
        engrenage(vx, dansLeDos(-7), [-1, 7], 2.2, 8, 1, m);
        engrenage(vx, dansLeDos(-7), [2.4, 3.6], 1.6, 6, 1, m);
        // la manivelle sur le côté
        vx.boite(4, 6, -5, 6, 7, -4, "#3A3F45");
        vx.boite(5, 3, -5, 6, 7, -4, "#3A3F45");
        vx.boite(5, 2, -5, 7, 3, -4, BOIS[0]);
      },
    },
    {
      id: "moulin-dos", nom: "Ailes du moulin", rarete: "legendaire", acces: "points", categorie: "Create",
      description: "Quatre grandes ailes de moulin en croix, leurs cadres de bois et leurs toiles. Le vent fait le reste.",
      styles: [
        { id: "toile", nom: "Toile blanche" },
        { id: "rouge", nom: "Toile rouge" },
        { id: "bleu", nom: "Toile bleue", acces: "jetons" },
        { id: "noir", nom: "Moulin noir", acces: "jetons", fois: 2 },
        { id: "arc-en-ciel", nom: "Arc-en-ciel", acces: "vote" },
      ],
      forme3d: (vx, s) => {
        const TOILES = { toile: ["#F4EFE6", "#DCD3C2"], rouge: ["#C62828", "#8E1B1B"], bleu: ["#1E88E5", "#1565C0"], noir: ["#2A2A30", "#141418"] };
        const ARC = ["#E53935", "#FDD835", "#43A047", "#1E88E5"];
        const bois = s && s.id === "noir" ? ["#5E6361", "#3A3F45"] : [BOIS[1], BOIS[2]];
        const R = Math.SQRT1_2;
        for (let a = -11; a <= 11; a++)
          for (let b = -11; b <= 11; b++) {
            const x = a + 0.5;
            const y = b + 0.5;
            // dans le repère des ailes, en croix à 45°
            const u = (x + y) * R;
            const w = (x - y) * R;
            let c = null;
            for (const [l, t, i] of [[u, w, 0], [-u, -w, 1], [w, -u, 2], [-w, u, 3]]) {
              if (l < 1.5 || l > 10.5 || t < -0.7 || t > 3.2) continue;
              const toile = s && s.id === "arc-en-ciel" ? [ARC[i], ARC[i]] : TOILES[s && s.id] || TOILES.toile;
              c = t < 0.7 ? bois[0] : Math.round(l) % 3 === 0 || t > 2.6 ? bois[1] : toile[Math.round(l + t) % 2];
            }
            if (Math.hypot(x, y) < 1.8) c = bois[1];
            if (c) vx.mettre(a, b + 7, -5, c);
          }
        // le moyeu et son arbre jusqu'au dos
        vx.boite(-1, 6, -6, 1, 8, -2, bois[1]);
        vx.boite(-3, 4, -4, 3, 10, -2, bois[0]);
      },
    },
    {
      id: "chaudiere-vapeur", nom: "Chaudière à vapeur", rarete: "legendaire", acces: "loterie", categorie: "Create",
      description: "Une chaudière en cuivre sur le dos, ses cerclages, son manomètre et sa cheminée qui fume. Pression : maximale.",
      ...avecMatieres,
      styles: [{ id: "cuivre", nom: "Cuivre" }, ...STYLES_MATIERE.filter((x) => x.id !== "cuivre")],
      forme3d: (vx, s) => {
        const [clair, moyen, sombre] = matiere(s, "cuivre");
        bretelles(vx, "#3A3F45");
        // la cuve : un cylindre debout
        for (let y = 0; y <= 11; y++)
          for (let x = -5; x <= 4; x++)
            for (let z = -10; z <= -3; z++) {
              const d = Math.hypot(x + 0.5, (z + 6.5) * 1.15);
              if (d > 4.6) continue;
              vx.mettre(x, y, z, y === 2 || y === 9 ? MATIERES.andesite[2] : d > 3.6 ? (x + y) % 5 === 0 ? clair : moyen : sombre);
            }
        vx.rond(12, 3.6, sombre, 1, 0, -6.5);
        // le manomètre
        vx.boite(-1, 5, -11, 1, 7, -10, "#F4EFE6");
        vx.mettre(0, 6, -12, "#C62828");
        // la cheminée et sa fumée, qui part en arrière (rien au-dessus de la tête)
        vx.boite(1, 12, -8, 3, 14, -6, "#3A3F45");
        for (const [x, y, z, r] of [[2, 14.6, -8.6, 0.9], [2.4, 14.4, -10.4, 1.1], [3, 14.2, -12.4, 1.2]])
          for (let i = Math.floor(x - r); i <= Math.ceil(x + r); i++)
            for (let j = Math.floor(y - r); j <= Math.ceil(y + r); j++)
              for (let k = Math.floor(z - r); k <= Math.ceil(z + r); k++)
                if (Math.hypot(i + 0.5 - x, j + 0.5 - y, k + 0.5 - z) <= r) vx.mettre(i, j, k, (i + j + k) % 3 ? "#ECEFF1" : "#B0BEC5");
        // le tuyau qui part sur le côté
        tube(vx, [-4.5, 8, -6.5], [-6.5, 3, -4], 0.6, 0.6, () => MATIERES.laiton[1]);
      },
    },
    {
      id: "cle-ingenieur", nom: "Clé de l'ingénieur", rarete: "epique", acces: "points", categorie: "Create",
      description: "La grande clé de l'atelier, en travers du dos : sa tête en roue dentée tourne, règle et démonte tout.",
      ...avecMatieres,
      styles: [{ id: "laiton", nom: "Laiton" }, ...STYLES_MATIERE.filter((x) => x.id !== "laiton")],
      forme3d: (vx, s) => {
        const m = matiere(s, "laiton");
        // la sangle en travers de la poitrine
        for (let y = 0; y < 12; y++) {
          const x = Math.round(-4 + (y / 11) * 7);
          for (const z of [2, -3]) vx.mettre(x, y, z, "#5C3A1A"), vx.mettre(x + 1, y, z, "#5C3A1A");
        }
        // le manche, en diagonale, et sa poignée de bois
        tube(vx, [-6, -2, -4.5], [5, 13, -4.5], 0.7, 0.6, (t) => (t < 0.35 ? (Math.floor(t * 20) % 2 ? BOIS[1] : BOIS[2]) : m[1]));
        // la tête : une roue dentée et ses deux mâchoires
        engrenage(vx, dansLeDos(-4), [5.5, 13.5], 2.6, 8, 2, m);
        vx.boite(7, 14, -6, 9, 18, -4, m[0]);
        vx.boite(4, 17, -6, 6, 19, -4, m[0]);
      },
    },
  ];

  // ───────────────────────── Capes ─────────────────────────
  const capes = [
    {
      id: "plans-ingenieur", nom: "Plans de l'ingénieur", rarete: "rare", acces: "points", categorie: "Create",
      description: "Un plan bleu tracé à la craie : son quadrillage, ses cotes et une roue dentée en coupe.",
      face: (u, v) => {
        const fond = (u + v) % 2 ? [24, 74, 150] : [22, 68, 140];
        const d = Math.hypot(u - 4.5, v - 6.5);
        const ang = Math.atan2(v - 6.5, u - 4.5);
        const dent = Math.cos(ang * 8) > 0.2;
        if ((d > 2.4 && d < (dent ? 4.3 : 3.4)) || d < 0.8) return [232, 244, 255];
        if (v === 13 && u >= 1 && u <= 8) return [232, 244, 255];
        if ((u === 1 || u === 8) && v >= 12 && v <= 14) return [232, 244, 255];
        if (u % 3 === 0 || v % 3 === 0) return [56, 110, 190];
        return fond;
      },
    },
  ];

  return { chapeaux, masques, ailes, capes };
};
