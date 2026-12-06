// La collection SparnaCraft : les pièces les plus travaillées du serveur, à l'image de SparnaCraft
// (l'engrenage et le globe du logo, les dirigeables, la brume et la lune).
// - « prestige » : une par type, en jetons seulement, très chères (PRIX_PRESTIGE) : elles ne
//   sortent ni des coffres ni de la loterie, ne s'achètent pas en Étoiles et ne sont pas
//   rééquilibrées par economie-cosmetiques.js. Les avoir prend du temps : c'est ce qui les rend rares.
// - le Drone-rouage et le Réacteur du Club : réservés aux membres du Club SparnaCraft.
// Repères : voir boutique.js (tête x -4..3, y 0..7, z -4..3, visage vers +z ; dos à z ≤ -3).
"use strict";

const PRIX_PRESTIGE = 5000;
const ACIER = ["#CFE0FF", "#9DBBFF", "#6E8FD8", "#46619E", "#2A3C6A", "#18233F"];
const GLOBE = ["#BFE4FF", "#6FB8FF", "#2F7FE0", "#1A4FA8"];
const OR = ["#FFF1A8", "#FFD54A", "#E0A21A", "#9C6A0E"];
const CUIR = ["#9A6232", "#7A4A22", "#5A3418", "#3A2210"];
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mel = (a, b, t) => rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * Math.max(0, Math.min(1, t))));
const hache = (u, v, s) => {
  const x = Math.sin(u * 127.1 + v * 311.7 + s * 74.7) * 43758.5453;
  return x - Math.floor(x);
};
const rond = (x, z, p = 4) => (Math.abs(x + 0.5) ** p + Math.abs(z + 0.5) ** p) ** (1 / p);

/** Le logo de SparnaCraft (l'engrenage d'acier et son globe) dans le plan (x, y), à la profondeur z.
 *  cx, cy : son centre (coordonnées continues) ; r : le rayon du globe. `relief` : le globe ressort. */
function logo(vx, cx, cy, z, r, relief = true) {
  const dents = 8;
  for (let x = Math.floor(cx - r - 3); x <= Math.ceil(cx + r + 3); x++)
    for (let y = Math.floor(cy - r - 3); y <= Math.ceil(cy + r + 3); y++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      if (d <= r) {
        // le globe : les océans, les terres plus claires, un méridien et l'équateur
        // deux continents (comme sur le logo), un reflet en haut à gauche, l'ombre sur le bord
        const terre = Math.hypot(dx + r * 0.35, dy - r * 0.3) < r * 0.45 || Math.hypot(dx - r * 0.4, dy + r * 0.25) < r * 0.4;
        const reflet = dx < -r * 0.3 && dy > r * 0.45;
        const c = reflet ? GLOBE[0] : terre ? GLOBE[1] : d > r - 0.7 ? GLOBE[3] : GLOBE[2];
        vx.mettre(x, y, z, c);
        if (relief && d < r - 1) vx.mettre(x, y, z - 1, c === GLOBE[0] ? GLOBE[0] : GLOBE[2]);
      } else if (d <= r + 1.2) {
        vx.mettre(x, y, z, dy > 0 ? ACIER[1] : ACIER[2]); // l'anneau de l'engrenage
      } else if (d <= r + 2.4 && Math.cos(a * dents) > 0.25) {
        vx.mettre(x, y, z, dy > 0.5 ? ACIER[0] : ACIER[2]); // ses dents
      }
    }
}

/** Un dessin de cape pixel par pixel : 16 lignes de 10 lettres, une lettre par couleur. */
const pixel = (dessin, pal, u, v) => rgb(pal[dessin[v][u]]);
// l'Étendard : cadre d'or, ciel de nuit, la lune et un petit dirigeable, l'engrenage et son globe
// d'or au milieu (le globe bleu dedans), la brume, puis une frange d'or
const PAL_ETENDARD = {
  O: "#FFE38A", o: "#E0A21A", d: "#8C5A0C", N: "#0B1230", n: "#1C2A5C", b: "#3A4F8F",
  S: "#E4EEFF", s: "#9DBBFF", t: "#5872B8", G: "#CFEAFF", g: "#4F9BEF", h: "#1F5BB8", L: "#8FD9A8",
  M: "#F4F7FF", W: "#FFFFFF", r: "#C9383F",
};
const ETENDARD = [
  "OdOdOdOdOd",
  "dNNWNNNMMd",
  "dNNNNNNNMd",
  "dNNNNNWNNd",
  "dNNsNNsNNd",
  "dNOOOOOONd",
  "dsOgghgOsd",
  "dNOgGLgONd",
  "dNOLgGgONd",
  "dsOhgghOsd",
  "dNOOOOOONd",
  "dNNsNNsNNd",
  "dnnnnnnnnd",
  "dbnbnbnbnd",
  "OOOOOOOOOO",
  "ONONONONON",
];

module.exports = () => {
  // ───── Cape : l'Étendard de SparnaCraft ─────
  const cape = {
    id: "etendard-sparnacraft", nom: "Étendard de SparnaCraft", rarete: "mythique", acces: "points", prestige: true, prix: PRIX_PRESTIGE, categorie: "Prestige",
    description: "L'étendard du serveur : le ciel de nuit, la pleine lune, un dirigeable qui file dans la brume, et l'engrenage d'acier de SparnaCraft brodé en grand, cerclé d'or. Une pièce de prestige.",
    face: (u, v) => pixel(ETENDARD, PAL_ETENDARD, u, v),
  };

  // ───── Chapeau : le Haut-de-forme de l'Aéronaute ─────
  const chapeau = {
    id: "haut-forme-aeronaute", nom: "Haut-de-forme de l'Aéronaute", rarete: "mythique", acces: "points", prestige: true, prix: PRIX_PRESTIGE, categorie: "Prestige",
    description: "Le chapeau des grands aéronautes de SparnaCraft : un haut-de-forme bleu nuit, son ruban d'engrenages de laiton, des lunettes de vol sur le bord, une petite hélice au sommet et un dirigeable miniature amarré à son flanc.",
    forme3d: (vx) => {
      const BLEU = ["#34487E", "#26365F", "#1A2546", "#111830"];
      // le bord, un peu relevé sur les côtés
      for (let x = -8; x <= 7; x++)
        for (let z = -8; z <= 7; z++) {
          const d = rond(x, z, 2.4);
          if (d > 6.9) continue;
          const y = Math.abs(x + 0.5) > 5.5 ? 9 : 8;
          vx.mettre(x, y, z, d > 6 ? BLEU[1] : BLEU[2]);
          if (d > 6) vx.mettre(x, y === 9 ? 9 : 8, z, BLEU[1]);
        }
      // le cylindre : haut et droit, un peu plus large en haut
      for (let y = 9; y <= 17; y++) {
        const r = y >= 16 ? 4.4 : 4.1;
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            const d = rond(x, z, 3);
            if (d > r) continue;
            const reflet = x === 2 && z > -3 && y > 11 && y < 16;
            vx.mettre(x, y, z, reflet ? BLEU[0] : d > r - 1 ? (x + z > 0 ? BLEU[1] : BLEU[2]) : BLEU[1]);
          }
      }
      // le ruban de laiton et ses petits engrenages
      for (let x = -5; x <= 4; x++)
        for (let z = -5; z <= 4; z++) {
          const d = rond(x, z, 3);
          if (d <= 4.1 && d > 3.1) {
            vx.mettre(x, 10, z, OR[2]);
            vx.mettre(x, 11, z, (x + z) % 2 ? OR[1] : OR[2]);
          }
        }
      const engrenage = (cx, cy, z) => {
        for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]])
          vx.mettre(cx + dx, cy + dy, z, dx === 0 && dy === 0 ? OR[3] : Math.abs(dx) + Math.abs(dy) === 2 ? OR[2] : OR[1]);
        for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0]]) vx.mettre(cx + dx, cy + dy, z, OR[2]);
      };
      engrenage(2, 11, 5);
      engrenage(-3, 12, 5);
      // les lunettes de vol, posées sur le devant du bord
      for (const cx of [-3, 2]) {
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) vx.mettre(cx + dx, 13 + dy, 5, CUIR[1]);
        vx.mettre(cx, 13, 5, "#9FE0FF");
        vx.mettre(cx, 13, 6, "#DFF6FF");
      }
      for (let x = -5; x <= 4; x++) if (x !== -3 && x !== 2) vx.mettre(x, 13, 5, CUIR[2]);
      // le dessus, et la petite hélice
      vx.boite(-1, 18, -1, 1, 20, 1, OR[2]);
      for (let k = 1; k <= 4; k++) {
        vx.mettre(-1 - k, 20, 0, k === 4 ? ACIER[0] : ACIER[1]);
        vx.mettre(k, 20, -1, k === 4 ? ACIER[0] : ACIER[1]);
      }
      vx.mettre(-1, 20, -1, OR[1]), vx.mettre(0, 20, 0, OR[1]);
      // le dirigeable miniature, amarré au flanc droit par un fil d'or
      for (let x = 7; x <= 12; x++) for (let y = 15; y <= 17; y++) for (let z = -2; z <= 1; z++) {
        const e = ((x - 9.5) / 3.2) ** 2 + ((y - 15.5) / 1.6) ** 2 + ((z + 0.5) / 2) ** 2;
        if (e <= 1) vx.mettre(x, y, z, y === 17 ? ACIER[0] : z === 1 ? ACIER[1] : ACIER[2]);
      }
      vx.mettre(9, 14, -1, CUIR[1]), vx.mettre(10, 14, -1, CUIR[1]);
      vx.mettre(13, 16, -1, OR[1]);
      for (const [x, y] of [[6, 15], [5, 14]]) vx.mettre(x, y, -1, OR[0]);
    },
  };

  // ───── Masque : l'Aviateur des brumes ─────
  const masque = {
    id: "masque-aviateur-brumes", nom: "Masque de l'Aviateur des brumes", rarete: "mythique", acces: "points", prestige: true, prix: PRIX_PRESTIGE, categorie: "Prestige",
    description: "Pour traverser la brume de SparnaCraft à bord d'un dirigeable : de grandes lunettes de vol cerclées de laiton aux verres bleu glacier, et un masque de cuir à respirateur ciselé, frappé du petit engrenage du serveur.",
    forme3d: (vx) => {
      // la sangle de cuir autour de la tête, au niveau des yeux
      for (let x = -5; x <= 4; x++) for (const z of [-5]) vx.mettre(x, 4, z, CUIR[2]);
      for (let z = -5; z <= 4; z++) vx.mettre(-5, 4, z, CUIR[2]), vx.mettre(4, 4, z, CUIR[2]);
      // les lunettes : deux gros cercles de laiton, les verres, leur reflet
      for (const cx of [-2.5, 2.5]) {
        for (let x = -5; x <= 4; x++)
          for (let y = 2; y <= 6; y++) {
            const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 4.5);
            if (d > 1.95) continue;
            if (d > 1.1) vx.mettre(x, y, 5, y >= 5 ? OR[1] : OR[2]);
            else vx.mettre(x, y, 5, y === 5 && x + 0.5 < cx ? "#FFFFFF" : "#8FD3FF"), vx.mettre(x, y, 6, "#BFE4FF");
          }
      }
      vx.mettre(-1, 4, 5, OR[3]), vx.mettre(0, 4, 5, OR[3]); // le pont
      // le masque de cuir sur le bas du visage, et le respirateur
      for (let x = -5; x <= 4; x++) for (let y = 0; y <= 2; y++) vx.mettre(x, y, 4, y === 2 ? CUIR[1] : CUIR[2]);
      for (let z = -1; z <= 3; z++) for (let y = 0; y <= 2; y++) vx.mettre(-5, y, z, CUIR[2]), vx.mettre(4, y, z, CUIR[2]);
      vx.boite(-2, 0, 5, 2, 3, 6, (x, y) => (y === 1 && (x === -2 || x === 1) ? ACIER[3] : OR[2]));
      vx.boite(-1, 0, 6, 1, 2, 8, (x, y, z) => (z === 7 ? ACIER[4] : ACIER[2]));
      // les filtres sur les côtés
      for (const x of [-4, 3]) vx.boite(x, 0, 5, x + 1, 2, 6, ACIER[3]), vx.mettre(x, 1, 6, ACIER[1]);
      // le petit engrenage de SparnaCraft, sur la joue gauche
      for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) vx.mettre(-4 + dx, 2 + dy, 5, dx === 0 && dy === 0 ? GLOBE[2] : ACIER[1]);
    },
  };

  // ───── Dos : le Sparnaéronef, un dirigeable de SparnaCraft ─────
  const ailes = {
    id: "sparnaeronef", nom: "Le Sparnaéronef", rarete: "mythique", acces: "points", prestige: true, prix: PRIX_PRESTIGE, categorie: "Prestige",
    description: "Le dirigeable de SparnaCraft, en modèle réduit, amarré dans ton dos : son enveloppe d'acier bleu aux côtes d'or, le logo du serveur sur le flanc, sa nacelle de bois, ses deux hélices et son fanion.",
    forme3d: (vx) => {
      // l'enveloppe : un long ballon horizontal, au-dessus des épaules
      const cx = -0.5, cy = 15.5, cz = -6;
      for (let x = -11; x <= 10; x++)
        for (let y = 11; y <= 20; y++)
          for (let z = -10; z <= -2; z++) {
            const e = ((x + 0.5 - cx - 0.5) / 10.6) ** 2 + ((y + 0.5 - cy) / 4.6) ** 2 + ((z + 0.5 - cz) / 3.8) ** 2;
            if (e > 1) continue;
            const cote = Math.abs(((x + 11) % 4)) === 0;
            const haut = y >= 18;
            vx.mettre(x, y, z, cote ? OR[2] : haut ? ACIER[1] : y <= 12 ? ACIER[3] : ACIER[2]);
          }
      // l'ailette et les gouvernails, à l'arrière (à gauche)
      for (let y = 13; y <= 18; y++) vx.mettre(-12, y, -6, y === 18 || y === 13 ? OR[2] : ACIER[3]);
      for (const z of [-9, -3]) for (let x = -13; x <= -11; x++) vx.mettre(x, 15, z, ACIER[3]);
      // le logo, de chaque côté de l'enveloppe
      logo(vx, 0, 15.5, -10, 2.2, false);
      logo(vx, 0, 15.5, -2, 2.2, false);
      // la nacelle de bois, sous le ballon, et ses cordes
      vx.boite(-4, 8, -8, 4, 10, -4, (x, y, z) => (y === 9 && (x === -4 || x === 3 || z === -8 || z === -5) ? OR[2] : (x + z) % 3 === 0 ? CUIR[2] : CUIR[1]));
      for (const x of [-4, 3]) for (const z of [-8, -5]) vx.mettre(x, 10, z, "#C9B48A");
      for (const x of [-2, 1]) vx.mettre(x, 9, -9, "#FFE59A"); // les hublots éclairés
      // les deux hélices, de part et d'autre de la nacelle
      for (const [px, sens] of [[-6, -1], [5, 1]]) {
        vx.mettre(px, 9, -6, OR[3]);
        vx.mettre(px + sens, 9, -6, OR[2]);
        for (const [dy, dz] of [[1, 0], [2, 0], [-1, 0], [-2, 0], [0, 1], [0, -1]]) vx.mettre(px + 2 * sens, 9 + dy, -6 + dz, ACIER[0]);
      }
      // le mât et son fanion bleu et or, à l'avant (à droite)
      for (let y = 20; y <= 23; y++) vx.mettre(7, y, -6, OR[3]);
      for (const [x, y, c] of [[8, 23, GLOBE[2]], [9, 23, GLOBE[2]], [8, 22, OR[1]], [9, 22, GLOBE[1]], [10, 22, GLOBE[2]]]) vx.mettre(x, y, -6, c);
      // les sangles qui le tiennent sur le dos
      for (let y = 3; y <= 10; y++) vx.mettre(-3, y, -3, CUIR[2]), vx.mettre(2, y, -3, CUIR[2]);
      for (const x of [-3, 2]) for (let z = -2; z <= 1; z++) vx.mettre(x, 12, z, CUIR[2]);
    },
  };

  // ───── Les pièces du Club (membres seulement) : le Drone-rouage et le Réacteur ─────
  // (les ids restent « couronne-club » et « sac-club » : les membres les portent déjà)
  const TC = ["#DCE8FF", "#8FB2FF", "#2A6BFF", "#1A44B8", "#0F2A78"];
  const droneClub = {
    id: "couronne-club", nom: "Drone-rouage du Club", rarete: "mythique", acces: "club", categorie: "Club",
    description: "Le compagnon des membres du Club : un petit drone de SparnaCraft qui flotte au-dessus de ton épaule gauche. Sa coque bleue est ceinte d'un engrenage d'or, son œil bleu glacier regarde devant toi, son rotor tourne au-dessus et son réacteur brille dessous. Tu le pilotes avec l'oreillette dorée. Il se porte tant qu'on est membre.",
    forme3d: (vx) => {
      // le centre du drone : au-dessus de l'épaule gauche (x positif), un peu plus haut que la tête
      const cx = 7, cy = 12, cz = 0;
      // la coque : une boule bleue, plus claire en haut à gauche, plus sombre dessous
      for (let x = cx - 3; x <= cx + 2; x++)
        for (let y = cy - 3; y <= cy + 2; y++)
          for (let z = cz - 3; z <= cz + 2; z++) {
            const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dz = z + 0.5 - cz;
            if (Math.hypot(dx, dy, dz) > 2.45) continue;
            vx.mettre(x, y, z, dy > 1 ? (dx < 0 ? TC[1] : TC[2]) : dy < -1 ? TC[4] : dx > 1 ? TC[3] : TC[2]);
          }
      // l'engrenage d'or qui ceint la coque, à l'équateur, et ses dents
      for (let x = cx - 5; x <= cx + 4; x++)
        for (let z = cz - 5; z <= cz + 4; z++) {
          const dx = x + 0.5 - cx, dz = z + 0.5 - cz, d = Math.hypot(dx, dz);
          if (z >= cz + 2 && Math.abs(dx) < 1.6) continue; // l'œil reste dégagé
          if (d > 2.2 && d <= 3.2) vx.mettre(x, cy - 1, z, (x + z) % 2 ? OR[1] : OR[2]);
          else if (d > 3.2 && d <= 4.2 && Math.cos(Math.atan2(dz, dx) * 8) > 0.3) vx.mettre(x, cy - 1, z, OR[0]);
        }
      // l'œil, devant : sa bague de laiton, le verre bleu glacier et son reflet
      for (let x = cx - 2; x <= cx + 1; x++)
        for (let y = cy - 2; y <= cy + 1; y++) {
          const bord = x === cx - 2 || x === cx + 1 || y === cy - 2 || y === cy + 1;
          if (bord && (x === cx - 2 || x === cx + 1) && (y === cy - 2 || y === cy + 1)) continue;
          vx.mettre(x, y, cz + 2, bord ? OR[2] : x === cx - 1 && y === cy ? "#FFFFFF" : "#7FE3FF");
        }
      vx.mettre(cx - 1, cy - 1, cz + 3, "#BFF3FF"), vx.mettre(cx, cy - 1, cz + 3, "#BFF3FF"), vx.mettre(cx - 1, cy, cz + 3, "#FFFFFF"), vx.mettre(cx, cy, cz + 3, "#BFF3FF");
      // le rotor : le mât, le moyeu d'or et quatre pales claires aux bouts dorés
      vx.boite(cx - 1, cy + 2, cz - 1, cx + 1, cy + 3, cz + 1, OR[3]);
      vx.boite(cx - 1, cy + 3, cz - 1, cx + 1, cy + 4, cz + 1, OR[1]);
      for (let k = 1; k <= 4; k++) {
        const c = k === 4 ? OR[0] : TC[0];
        for (const z of [cz - 1, cz]) vx.mettre(cx - 1 - k, cy + 3, z, c), vx.mettre(cx + k, cy + 3, z, c);
        for (const x of [cx - 1, cx]) vx.mettre(x, cy + 3, cz - 1 - k, c), vx.mettre(x, cy + 3, cz + k, c);
      }
      // le réacteur dessous, qui le tient en l'air : sa tuyère et sa lueur
      vx.boite(cx - 1, cy - 4, cz - 1, cx + 1, cy - 3, cz + 1, TC[4]);
      vx.boite(cx - 1, cy - 5, cz - 1, cx + 1, cy - 4, cz + 1, "#7FE3FF");
      vx.mettre(cx - 1, cy - 6, cz - 1, "#BFF3FF"), vx.mettre(cx, cy - 6, cz, "#BFF3FF");
      // l'antenne, à l'arrière, et sa petite étoile
      vx.mettre(cx + 1, cy + 2, cz - 2, ACIER[3]), vx.mettre(cx + 1, cy + 3, cz - 2, ACIER[3]), vx.mettre(cx + 1, cy + 4, cz - 2, OR[0]);
      // l'oreillette dorée, sur l'oreille gauche, et son micro
      vx.boite(4, 3, -1, 5, 6, 1, (x, y) => (y === 4 ? TC[2] : OR[1]));
      for (let z = 1; z <= 3; z++) vx.mettre(4, 3, z, OR[2]);
      vx.mettre(4, 3, 4, TC[1]);
    },
  };

  const sacClub = {
    id: "sac-club", nom: "Réacteur du Club", rarete: "mythique", acces: "club", categorie: "Club",
    description: "Le réacteur dorsal des membres du Club : deux réservoirs bleu SparnaCraft cerclés d'or, le logo du serveur en médaillon entre les deux, des ailerons sur les flancs et deux tuyères qui crachent une flamme bleu glacier. On ne peut l'avoir qu'au Club, et il se porte tant qu'on est membre.",
    forme3d: (vx) => {
      // les bretelles et leurs boucles d'or
      for (const x of [-3, 2]) {
        for (let z = -2; z <= 1; z++) vx.mettre(x, 12, z, ACIER[5]);
        for (let y = 6; y <= 11; y++) vx.mettre(x, y, 2, ACIER[5]);
        vx.mettre(x, 8, 2, OR[1]), vx.mettre(x, 11, -3, ACIER[5]);
      }
      // la plaque de dos, collée au joueur, bordée d'or
      vx.boite(-4, 2, -3, 4, 11, -2, (x, y) => (x === -4 || x === 3 || y === 2 || y === 10 ? OR[2] : ACIER[4]));
      // les deux réservoirs : des cylindres bleus, un reflet sur le côté, deux bagues d'or, un dôme
      const cz = -5.5;
      for (const [cr, cote] of [[-3.1, -1], [2.1, 1]]) {
        for (let y = 2; y <= 12; y++) {
          const r = y <= 9 ? 2 : y === 10 ? 1.7 : y === 11 ? 1.1 : 0.5;
          for (let x = Math.floor(cr - 2); x <= Math.ceil(cr + 2); x++)
            for (let z = -8; z <= -3; z++) {
              const dx = x + 0.5 - cr, dz = z + 0.5 - cz;
              if (Math.hypot(dx, dz) > r) continue;
              let c;
              if (y >= 10) c = y === 10 ? OR[2] : OR[1];
              else if (y === 4 || y === 8) c = (x + z) % 3 === 0 ? OR[0] : OR[1];
              else if (dz < -1 && dx > -1.3 && dx < -0.4) c = TC[0];
              else c = dx * cote > 1.1 ? TC[3] : dz < -0.8 ? TC[2] : TC[3];
              vx.mettre(x, y, z, c);
            }
        }
        // la tuyère, puis la flamme bleu glacier qui s'affine vers le bas
        const tuyere = [[1, 1.6, ACIER[4]], [0, 1.2, ACIER[5]], [-1, 1.1, "#FFFFFF"], [-2, 0.9, "#BFF3FF"], [-3, 0.7, "#7FE3FF"], [-4, 0.5, TC[2]]];
        for (const [y, r, c] of tuyere)
          for (let x = Math.floor(cr - 2); x <= Math.ceil(cr + 2); x++)
            for (let z = -8; z <= -3; z++) {
              const d = Math.hypot(x + 0.5 - cr, z + 0.5 - cz);
              if (d <= r) vx.mettre(x, y, z, y === 0 && d < 0.8 ? "#7FE3FF" : c);
            }
        // l'aileron sur le flanc extérieur
        const xa = cote < 0 ? -6 : 4;
        for (let y = 3; y <= 8; y++) for (const z of [-6, -5]) vx.mettre(xa, y, z, y % 2 ? TC[3] : OR[2]);
        for (let y = 2; y <= 5; y++) for (const z of [-6, -5]) vx.mettre(xa + cote, y, z, y === 2 ? OR[1] : TC[4]);
      }
      // la colonne entre les réservoirs, la jauge sur le dessus, et le logo en médaillon
      vx.boite(-1, 2, -8, 0, 11, -3, (x, y) => (y % 3 === 0 ? OR[2] : ACIER[5]));
      vx.mettre(-1, 11, -6, OR[1]), vx.mettre(-1, 11, -7, "#FFFFFF");
      logo(vx, -0.5, 6.5, -9, 1.4, true);
    },
  };

  // ───── Les pièces des grades (Éclaireur, Aéronaute, Commandant) : données avec le grade ─────
  const casquetteEclaireur = {
    id: "casquette-eclaireur", nom: "Casquette de l'Éclaireur", rarete: "epique", acces: "donateur", categorie: "Grades",
    description: "La casquette des Éclaireurs de SparnaCraft : six pans turquoise, une visière bien droite, la boussole-engrenage de laiton sur le front et une plume pour repérer le chemin. Donnée avec le grade Éclaireur.",
    forme3d: (vx) => {
      const T = ["#C8F6FF", "#7FE3FF", "#3FB4D6", "#1F7A99", "#13506A"];
      // le bandeau autour de la tête (y 6 et 7), puis la calotte en dôme au-dessus
      for (let y = 6; y <= 11; y++) {
        const r = y <= 8 ? 5 : y === 9 ? 4.5 : y === 10 ? 3.6 : 2.2;
        for (let x = -6; x <= 5; x++)
          for (let z = -6; z <= 5; z++) {
            const d = rond(x, z, 3);
            if (d > r || (y <= 7 && d < r - 1.2)) continue;
            // six pans, séparés par une couture plus sombre
            const a = Math.atan2(z + 0.5, x + 0.5) + Math.PI;
            const t = (a / (2 * Math.PI)) * 6;
            const couture = y >= 8 && Math.abs((t % 1) - 0.5) > 0.42;
            vx.mettre(x, y, z, y <= 7 ? (y === 6 ? T[4] : T[3]) : couture ? T[3] : Math.floor(t) % 2 ? T[1] : T[2]);
          }
      }
      vx.boite(-1, 12, -1, 1, 13, 1, OR[1]); // le bouton du dessus
      // la visière, arrondie, plus claire sur le bord
      for (const [z, x1, x2] of [[5, -5, 4], [6, -5, 4], [7, -4, 3], [8, -3, 2]])
        for (let x = x1; x <= x2; x++) vx.mettre(x, 6, z, z === 8 || x === x1 || x === x2 ? T[2] : T[3]);
      // la boussole-engrenage sur le front : un disque de laiton, ses dents, le globe et l'aiguille
      for (let x = -4; x <= 3; x++)
        for (let y = 6; y <= 10; y++) {
          const dx = x + 0.5, dy = y + 0.5 - 8.5, d = Math.hypot(dx, dy);
          if (d <= 1.2) vx.mettre(x, y, 5, y === 8 && x === -1 ? "#E04848" : GLOBE[d < 0.8 ? 1 : 2]);
          else if (d <= 2.1) vx.mettre(x, y, 5, y >= 9 ? OR[0] : OR[1]);
          else if (d <= 2.9 && Math.cos(Math.atan2(dy, dx) * 6) > 0.4) vx.mettre(x, y, 5, OR[2]);
        }
      // la plume, piquée sur le côté gauche, qui monte vers l'arrière
      for (const [x, y, z, c] of [[5, 8, -1, "#FFFFFF"], [5, 9, -2, "#FFFFFF"], [6, 10, -2, "#E8FBFF"], [6, 11, -3, T[0]], [7, 12, -3, T[1]], [7, 13, -4, T[2]], [6, 9, -2, T[0]], [6, 12, -4, T[0]]])
        vx.mettre(x, y, z, c);
    },
  };

  const chapeauAeronaute = {
    id: "chapeau-aeronaute", nom: "Chapeau de l'Aéronaute", rarete: "legendaire", acces: "donateur", categorie: "Grades",
    description: "Le bonnet de vol des Aéronautes de SparnaCraft : cuir bleu surpiqué, oreillettes doublées de fourrure, lunettes de laiton relevées sur le front et, sur le côté, l'insigne à hélice du serveur. Donné avec les grades Aéronaute et Commandant.",
    forme3d: (vx) => {
      const B = ["#C9DAFF", "#8FAEF0", "#5C7CC8", "#3A5596", "#24386A"];
      const F = ["#FFF6E6", "#E2D3B8"];
      // la calotte de cuir : le front, les côtés et l'arrière de la tête, puis le dessus bombé
      for (let y = 2; y <= 10; y++)
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            const cx = x === -5 || x === 4, avant = z === 4, arriere = z === -5;
            if (y <= 7) {
              if (avant ? y < 6 : arriere ? false : cx ? y < 4 : true) continue; // la tête et le visage
              if (!cx && !avant && !arriere) continue;
            } else if (y === 9 && rond(x, z, 3) > 4.6) continue;
            else if (y === 10 && rond(x, z, 3) > 3.2) continue;
            const couture = (x === -1 || x === 0) && y >= 8;
            vx.mettre(x, y, z, couture ? B[4] : y >= 9 ? (y === 10 ? B[1] : B[2]) : (x + y + z) % 4 === 0 ? B[3] : B[2]);
          }
      vx.boite(-1, 11, -1, 1, 12, 1, OR[1]); // le bouton du dessus
      // la fourrure tout le long du front
      for (let x = -5; x <= 4; x++) vx.mettre(x, 6, 5, (x + 6) % 2 ? F[0] : F[1]);
      // les oreillettes, doublées de fourrure, et leurs lanières
      for (const x of [-6, 5]) {
        for (let y = 1; y <= 5; y++) for (let z = -2; z <= 1; z++) vx.mettre(x, y, z, y === 1 ? F[0] : z === 1 || y === 5 ? B[2] : B[3]);
        vx.mettre(x, 0, 0, B[4]), vx.mettre(x, -1, 0, OR[2]);
      }
      // les lunettes de laiton relevées sur le front, verres bleu ciel et reflet
      for (let x = -5; x <= 4; x++) vx.mettre(x, 8, 5, CUIR[2]);
      for (const cx of [-2.5, 1.5])
        for (let x = -5; x <= 4; x++)
          for (let y = 6; y <= 10; y++) {
            const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 8.5);
            if (d > 1.6) continue;
            if (d > 0.9) vx.mettre(x, y, 5, y >= 9 ? OR[0] : OR[1]);
            else vx.mettre(x, y, 5, "#8FD3FF"), vx.mettre(x, y, 6, y === 8 && x + 0.5 < cx ? "#FFFFFF" : "#BFE4FF");
          }
      vx.mettre(-1, 8, 6, OR[3]), vx.mettre(0, 8, 6, OR[3]); // le pont
      // l'insigne à hélice sur le côté gauche : un petit engrenage d'or et ses deux pales
      for (const [dy, dz, c] of [[0, 0, GLOBE[2]], [1, 0, OR[1]], [-1, 0, OR[1]], [0, 1, OR[1]], [0, -1, OR[1]], [1, 1, OR[2]], [-1, -1, OR[2]], [1, -1, OR[2]], [-1, 1, OR[2]]])
        vx.mettre(5, 8 + dy, -1 + dz, c);
      for (const [dy, dz] of [[2, 1], [3, 2], [-2, -3], [-3, -4]]) vx.mettre(5, 8 + dy, -1 + dz, ACIER[1]);
    },
  };

  const sacHelice = {
    id: "sac-helice-aeronaute", nom: "Sac-hélice de l'Aéronaute", rarete: "legendaire", acces: "donateur", categorie: "Grades",
    description: "Le sac de vol des Aéronautes : bleu ciel cerclé de laiton, le logo de SparnaCraft en relief, deux tuyères de cuivre sur les flancs et une grande hélice au-dessus des épaules. Donné avec les grades Aéronaute et Commandant.",
    forme3d: (vx) => {
      const B = ["#E4EEFF", "#9DBBFF", "#6E8FD8", "#46619E", "#2A3C6A"];
      const CU = ["#F2A65A", "#C8723A", "#8A4A22"];
      // les bretelles
      for (const x of [-3, 2]) {
        for (let z = -2; z <= 1; z++) vx.mettre(x, 12, z, CUIR[2]);
        for (let y = 6; y <= 11; y++) vx.mettre(x, y, 2, CUIR[2]);
        vx.mettre(x, 8, 2, OR[1]);
      }
      // le corps du sac, aux coins arrondis, cerclé de laiton sur le dos
      for (let y = 2; y <= 11; y++)
        for (let x = -5; x <= 4; x++)
          for (let z = -7; z <= -3; z++) {
            if ((x === -5 || x === 4) && (y === 2 || y === 11)) continue;
            const dos = z === -7;
            const bord = dos && (x === -5 || x === 4 || y === 2 || y === 11);
            vx.mettre(x, y, z, bord ? ((x + y) % 3 ? OR[2] : OR[1]) : dos ? B[2] : y === 11 ? B[1] : B[3]);
          }
      // le logo en relief au milieu du dos
      logo(vx, 0, 7, -8, 1.9, true);
      // les tuyères de cuivre, et leur fumée
      for (const x of [-6, 5]) {
        for (let y = 3; y <= 9; y++) for (let z = -6; z <= -5; z++) vx.mettre(x, y, z, y === 9 ? CU[0] : y % 3 === 0 ? CU[2] : CU[1]);
        vx.mettre(x, 2, -6, ACIER[3]), vx.mettre(x, 2, -5, ACIER[3]);
      }
      // le mât et l'hélice au-dessus : deux longues pales aux bouts dorés
      vx.boite(-1, 12, -6, 1, 15, -4, (x, y) => (y === 14 ? OR[1] : OR[3]));
      for (let k = 0; k <= 6; k++) {
        const c = k >= 5 ? OR[0] : k === 0 ? OR[2] : B[0];
        for (const z of [-6, -5]) vx.mettre(-2 - k, 15, z, c), vx.mettre(1 + k, 15, z, c);
      }
      vx.boite(-1, 15, -6, 1, 17, -4, OR[1]); // le moyeu
    },
  };

  const couronneCommandant = {
    id: "couronne-commandant", nom: "Couronne du Commandant", rarete: "mythique", acces: "donateur", categorie: "Grades",
    description: "La couronne des Commandants de SparnaCraft : un anneau d'or taillé comme un engrenage, ses fleurons coiffés de perles, un rubis et deux saphirs sur le front, le velours rouge au-dessus de la tête et le globe du logo tout en haut. Donnée avec le grade Commandant.",
    forme3d: (vx) => {
      const ROUGE = ["#C8344E", "#9A1F38", "#6A1024"];
      // l'anneau : trois rangées d'or sur le pourtour de la tête, et ses fleurons en dents d'engrenage
      for (let x = -6; x <= 5; x++)
        for (let z = -6; z <= 5; z++) {
          const d = rond(x, z, 4);
          if (d > 5.05 || d < 4.0) continue;
          for (let y = 6; y <= 8; y++) vx.mettre(x, y, z, y === 8 ? OR[0] : y === 6 ? OR[3] : (x + z) % 2 ? OR[1] : OR[2]);
          const h = Math.cos(Math.atan2(z + 0.5, x + 0.5) * 8);
          if (h > 0.55) vx.mettre(x, 9, z, OR[1]), vx.mettre(x, 10, z, OR[1]), vx.mettre(x, 11, z, "#FFF7E0");
          else if (h > 0) vx.mettre(x, 9, z, OR[2]);
        }
      // le velours rouge qui bombe au-dessus de la tête
      for (let y = 8; y <= 10; y++) {
        const r = y === 8 ? 4 : y === 9 ? 3.6 : 2.6;
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            if (rond(x, z, 3) > r) continue;
            vx.mettre(x, y, z, y === 10 ? ROUGE[0] : (x + z) % 2 ? ROUGE[1] : ROUGE[2]);
          }
      }
      // les arceaux d'or qui se croisent, et le globe au sommet
      for (let k = -3; k <= 2; k++) vx.mettre(k, 11, 0, OR[1]), vx.mettre(k, 11, -1, OR[1]), vx.mettre(0, 11, k, OR[1]), vx.mettre(-1, 11, k, OR[1]);
      vx.boite(-1, 12, -1, 1, 13, 1, OR[2]);
      for (let x = -2; x <= 1; x++)
        for (let y = 13; y <= 16; y++)
          for (let z = -2; z <= 1; z++) {
            const d = Math.hypot(x + 0.5, y + 0.5 - 14.5, z + 0.5);
            if (d > 2.1) continue;
            vx.mettre(x, y, z, y === 14 ? OR[1] : d < 1.4 ? GLOBE[1] : (x + y) % 2 ? GLOBE[2] : GLOBE[1]);
          }
      vx.mettre(-1, 17, -1, OR[0]), vx.mettre(0, 17, 0, OR[0]), vx.mettre(-1, 17, 0, OR[1]), vx.mettre(0, 17, -1, OR[1]);
      // les pierres sur le front : un rubis au milieu, deux saphirs
      vx.boite(-1, 7, 5, 1, 9, 6, ROUGE[0]);
      vx.mettre(-1, 8, 6, "#FF8FA0");
      for (const x of [-4, 3]) vx.mettre(x, 7, 5, GLOBE[2]), vx.mettre(x, 7, 6, GLOBE[1]);
    },
  };

  return {
    PRIX_PRESTIGE,
    capes: [cape],
    chapeaux: [chapeau, droneClub, casquetteEclaireur, chapeauAeronaute, couronneCommandant],
    masques: [masque],
    ailes: [ailes, sacClub, sacHelice],
  };
};
