// Nouveaux cosmétiques (saison 3) : clins d'œil aux jeux, mangas, séries et films, et des idées
// originales. Hommages seulement : aucun nom de marque ni de personnage, aucun logo.
//
// Chacun est décrit en 3D (forme3d(vx, s)) : le générateur en déduit le dessin du skin pour le jeu
// sans mod. Repères : voir modeles-3d.js. Tête : x -4..4, y 0..8, z -4..4 (visage vers +z), coque du
// calque à 1 px (x -5 / 4, y 8, z -5 / 4). Corps : x -4..4, y 0..12, z -2..2 (dos à z ≤ -3).
"use strict";

const { epee, tube, bandouliere, ceinture } = require("./armes");
const { sangle } = require("./formes");

/** Les cinq boucliers du héros, d'un jeu à l'autre : la forme (dedans(X, Y), X et Y au centre des
 *  pixels, X = 0 au milieu du dos) et la couleur de chaque pixel de la face, et ce qui est en relief. */
function bouclierHeros(vx, id) {
  sangle(vx, "#4E342E");
  for (const x of [-3, 2]) for (let y = 1; y <= 8; y++) vx.mettre(x, y, -3, "#3E2723");
  // l'écu : le haut un peu bombé, les côtés droits, puis il s'affine jusqu'à la pointe du bas
  const ecu = (X, Y) => {
    if (Y > 11.5 - (Math.abs(X) > 4 ? 1 : 0) || Y < -3) return false;
    const hw = Y >= 4 ? 5.6 : 5.6 * Math.pow(Math.max(0, (Y + 3.4) / 7.4), 0.6);
    return Math.abs(X) <= hw;
  };
  const rond = (X, Y) => Math.hypot(X, Y - 5) <= 6.4;
  const octo = (X, Y) => Math.abs(X) <= 5.6 && Math.abs(Y - 5) <= 5.6 && Math.abs(X) + Math.abs(Y - 5) <= 7.8;
  const forme = id === "bois" || id === "heros-vents" ? rond : id === "antique" ? octo : ecu;
  const dedans = (x, y) => forme(x + 0.5, y + 0.5);
  const bordure = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !dedans(x + a, y + b));
  // l'oiseau aux ailes levées (la tête au milieu, la queue en bas), en grand et en petit ;
  // l'emblème de bois de la forêt : un losange rouge et son cœur
  const OISEAU = ["....RR....", "R...RR...R", "RR..RR..RR", ".RRRRRRRR.", "..RRRRRR..", "...RRRR...", "....RR....", "...R..R..."];
  const PETIT_OISEAU = ["..RR..", "R.RR.R", "RRRRRR", ".RRRR.", "..RR..", ".R..R."];
  const EMBLEME = ["...RR...", "..R..R..", ".R.RR.R.", ".R.RR.R.", "..R..R..", "...RR..."];
  const motifEn = (m, x, y, x0, y0) => (m[y0 - y] || "")[x - x0] === "R";
  const oiseau = (x, y, x0, y0) => motifEn(OISEAU, x, y, x0, y0);
  for (let x = -7; x <= 6; x++)
    for (let y = -4; y <= 11; y++) {
      if (!dedans(x, y)) continue;
      const X = x + 0.5, Y = y + 0.5;
      const bord = bordure(x, y);
      const d = Math.hypot(X, Y - 5);
      let face, relief = null, creux = false;
      if (id === "bois") {
        // le petit bouclier de bois de la forêt : des planches, un cerclage de fer, l'emblème rouge
        const planche = Math.floor((x + 7) / 3);
        face = (x + 7) % 3 === 0 ? "#6B4422" : planche % 2 ? "#B07A3E" : "#9A6630";
        if (d > 5.5) relief = (x * 3 + y) % 7 === 0 ? "#9E9E9E" : "#6E6E6E";
        if (motifEn(EMBLEME, x, y, -4, 7)) relief = x === -1 || x === 0 ? "#8A0E14" : "#C4151D";
      } else if (id === "heros-vents") {
        // le bouclier rond du héros des vents : l'acier bleuté, ses rivets, le disque bleu et l'oiseau
        face = d > 3.8 ? (Y - X > 4 ? "#D7E2EE" : "#AFC3D6") : "#2A57B8";
        if (d > 5.6) relief = "#E6ECF2";
        if (d > 4.6 && d < 5.4 && Math.round(Math.atan2(Y - 5, X) / (Math.PI / 4)) * (Math.PI / 4) - Math.atan2(Y - 5, X) < 0.18 && Math.round(Math.atan2(Y - 5, X) / (Math.PI / 4)) * (Math.PI / 4) - Math.atan2(Y - 5, X) > -0.18) relief = "#5E6772";
        if (d > 3.2 && d <= 3.8) relief = "#C9D3DE";
        if (motifEn(PETIT_OISEAU, x, y, -3, 7)) relief = "#C4151D";
      } else if (id === "miroir") {
        // le bouclier miroir : un grand miroir enfoncé, cadre rouge et bordure d'or, le soleil d'or en haut
        const cadre = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => !dedans(x + a, y + b));
        if (bord) relief = (x + y) % 2 ? "#FFD54A" : "#E8B738";
        else if (cadre) relief = "#B3121B";
        else {
          creux = true;
          const reflet = (X - Y + 20) % 6;
          face = reflet < 1.2 ? "#FFFFFF" : reflet < 2.4 ? "#D8F3FF" : Y > 5 ? "#BCD2E6" : "#9FB3C8";
        }
        if (Math.hypot(X, Y - 8.6) < 1.6) relief = Math.hypot(X, Y - 8.6) < 0.8 ? "#FFF3B0" : "#E8B738";
        face = face || "#B3121B";
      } else if (id === "antique") {
        // le bouclier antique : l'ardoise sombre, les lignes de lumière bleue et le cœur qui brille
        face = (x * 3 + y * 5) % 11 === 0 ? "#3A3F48" : "#2B2F36";
        if (bord) relief = "#5A5148";
        const ligne = Math.abs(d - 3.4) < 0.45 || ((Math.abs(X) < 0.6 || Math.abs(Y - 5) < 0.6) && d > 3.4 && d < 5.4);
        if (ligne && !bord) relief = "#4FE3FF";
        if (d < 1.3) relief = d < 0.8 ? "#E6FDFF" : "#7FEFFF";
        if (bord && Math.abs(Math.abs(X) - Math.abs(Y - 5)) < 0.8) relief = "#8A7A60";
      } else {
        // le bouclier du royaume : bleu nuit, bordure d'argent, l'oiseau rouge et le triangle d'or
        face = Y - X > 6 ? "#2A52B0" : "#1E3A8A";
        if (bord) relief = "#C9CED6";
        else if (oiseau(x, y, -5, 6)) relief = "#C4151D";
        else if (y >= 8 && y <= 10 && Math.abs(X) <= 11 - y) relief = y === 10 ? "#FFE08A" : "#E8B738";
      }
      // le dos d'acier contre le joueur, la face, et le relief devant
      vx.mettre(x, y, -4, "#7D8794");
      if (!creux || face) vx.mettre(x, y, -5, face || relief);
      if (relief) vx.mettre(x, y, -6, relief);
      if (id === "miroir" && bord) vx.mettre(x, y, -7, relief);
    }
}

const mod = (a, n) => ((a % n) + n) % n;
/** Un cône (ou une mèche) de a à b, du rayon r0 au rayon r1. */
function cone(vx, a, b, r0, r1, couleur) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d) || 1;
  for (let s = 0; s <= L; s += 0.35) {
    const t = s / L;
    const r = r0 + (r1 - r0) * t;
    const c = [0, 1, 2].map((k) => a[k] + d[k] * t);
    for (let x = Math.floor(c[0] - r); x <= Math.ceil(c[0] + r); x++)
      for (let y = Math.floor(c[1] - r); y <= Math.ceil(c[1] + r); y++)
        for (let z = Math.floor(c[2] - r); z <= Math.ceil(c[2] + r); z++)
          if (Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1], z + 0.5 - c[2]) <= r + 0.15 && !vx.a(x, y, z)) vx.mettre(x, y, z, typeof couleur === "function" ? couleur(t, x, y, z) : couleur);
  }
}
const boule = (vx, [cx, cy, cz], r, c) => cone(vx, [cx, cy, cz], [cx, cy, cz + 0.01], r, r, c);
/** La coque autour de la tête : le dessus, et les côtés de y = bas à 7. */
function calotte(vx, c, bas = 6, sansDevant = false) {
  const col = (x, y, z) => (typeof c === "function" ? c(x, y, z) : c);
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, 8, z, col(x, 8, z));
  for (let y = bas; y <= 7; y++) {
    for (let x = -5; x <= 4; x++) {
      vx.mettre(x, y, -5, col(x, y, -5));
      if (!sansDevant) vx.mettre(x, y, 4, col(x, y, 4));
    }
    for (let z = -5; z <= 4; z++) {
      vx.mettre(-5, y, z, col(-5, y, z));
      vx.mettre(4, y, z, col(4, y, z));
    }
  }
}
/** Un dessin sur le devant de la tête : f(u, v) avec u de 0 (gauche vu de face) à 7, v de 0 (haut) à 7. */
function visage(vx, f, z = 4) {
  for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) vx.mettre(-4 + u, 7 - v, z, f(u, v));
}
/** Un rebord rond horizontal (chapeau), centré sur la tête (x et z de -4 à 3 : le centre est en 0). */
const bord = (vx, y, r, c, trou = 0) => vx.rond(y, r, c, 1, 0, 0, trou);
/** Les bretelles d'un sac à dos, devant et sur les épaules. */
function bretelles(vx, c) {
  for (const x of [-3, 2]) {
    for (let y = 1; y <= 11; y++) vx.mettre(x, y, 2, c);
    for (let z = -2; z <= 2; z++) vx.mettre(x, 12, z, c);
  }
}
/** Une boîte collée au dos : x1..x2, y1..y2, de z = -3 sur `p` voxels. */
const auDos = (vx, x1, y1, x2, y2, p, c) => vx.boite(x1, y1, -2 - p, x2, y2, -2, c);

module.exports = ({ C }) => {
  // ───────────────────────── Chapeaux ─────────────────────────
  const chapeaux = [
    {
      id: "bonnet-heros", nom: "Bonnet du héros du temps", rarete: "epique", acces: "points", categorie: "Jeux vidéo",
      description: "Le long bonnet de feutre vert, gonflé sur le crâne, qui part en arrière et retombe en pointe dans le dos, et la frange dorée qui balaie le front. Pour sauver le royaume à coups d'épée. Ou son reflet sombre, sorti du miroir.",
      styles: [
        { id: "origine", nom: "Original" },
        { id: "ombre-heros", nom: "Reflet sombre" },
      ],
      stylesCouleur: true,
      forme3d: (vx, s) => {
        const sombre = s && s.id === "ombre-heros";
        // le feutre : un vert franc, plus clair sur le dessus, plus sombre dessous et vers la pointe
        const [clair, vert, ombre, fonce] = sombre ? ["#4A4A56", "#30303A", "#202028", "#121216"] : ["#5CB84A", "#3E9E36", "#2E8228", "#1F6A1E"];
        const feutre = (x, y, z) => (y >= 9 ? clair : y <= 6 || z <= -7 ? ombre : mod(x * 5 + y * 3 + z * 7, 11) === 0 ? clair : vert);
        // les cheveux : dorés et cuivrés en mèches (argent pour le reflet)
        const [m1, m2, m3] = sombre ? ["#F2F4F8", "#C9CED8", "#9AA1AE"] : ["#F4BE4E", "#E39A2E", "#B8731F"];
        const meche = (x, y) => (mod(x + y * 2, 5) === 0 ? m3 : mod(x + y, 2) ? m1 : m2);

        // 1. la frange balayée sur le front, qui laisse les yeux libres, et les longues mèches
        //    qui couvrent les tempes et descendent le long des joues
        const frange = [
          [-4, 5], [-3, 5], [-2, 5], [-1, 5], [0, 5], [1, 5], [2, 5], [3, 5],
          [-4, 4], [-3, 4], [1, 4], [2, 4], [3, 4],
        ];
        for (const [x, y] of frange) vx.mettre(x, y, 4, meche(x, y));
        vx.mettre(3, 3, 4, meche(3, 3)); // la mèche qui retombe sur la tempe
        for (let y = 5; y >= 1; y--) vx.mettre(-4, y, 5, meche(-4, y)); // la grande mèche devant l'oreille droite
        for (let y = 5; y >= 2; y--) vx.mettre(3, y, 5, meche(3, y));
        for (const x of [-5, 4])
          for (let y = 1; y <= 5; y++)
            for (let z = 0; z <= 4; z++) if ((y >= 2 && y <= 5 && z >= 2) || (y >= 4 && y <= 5)) vx.mettre(x, y, z, meche(x + z, y));
        // la nuque : les cheveux qui dépassent sous le bonnet, derrière
        for (let x = -5; x <= 4; x++) for (let y = 3; y <= 5; y++) vx.mettre(x, y, -5, meche(x, y));

        // 2. le bonnet qui enveloppe le crâne : le dessus, et les côtés jusqu'au front (y = 6)
        calotte(vx, feutre, 6);
        // il est gonflé : une couche de plus au-dessus, plus petite, arrondie aux coins et tirée vers l'arrière
        for (let x = -4; x <= 3; x++)
          for (let z = -5; z <= 2; z++) if (!((x === -4 || x === 3) && (z === -5 || z === 2))) vx.mettre(x, 9, z, feutre(x, 9, z));
        // le bord sur le front, d'un vert plus sombre
        for (let x = -5; x <= 4; x++) vx.mettre(x, 6, 4, ombre);

        // 3. la longue pointe : elle part de l'arrière du crâne, file vers l'arrière, puis retombe dans le dos
        cone(vx, [-0.5, 7.5, -4.5], [-0.5, 6.5, -8], 3.4, 2.3, (tt, x, y, z) => feutre(x, y, z));
        cone(vx, [-0.5, 6.5, -8], [-0.5, 2.5, -9.8], 2.3, 1.2, (tt, x, y) => (y <= 3 ? fonce : ombre));
        cone(vx, [-0.5, 2.5, -9.8], [-0.5, -1, -10.2], 1.2, 0.4, () => fonce);
      },
    },
    {
      id: "capuche-banane", nom: "Capuche de la banane", rarete: "rare", acces: "points", categorie: "Jeux vidéo",
      description: "Toute la tête dans une banane bien mûre, le visage à l'air. Sérieusement absurde.",
      visage: true,
      forme3d: (vx) => {
        const jaune = (x, y) => (mod(x * 3 + y, 7) === 0 ? "#E0B81E" : "#FCE04A");
        calotte(vx, jaune, -1, true);
        visage(vx, (u, v) => (u <= 0 || u >= 7 || v <= 0 || v >= 7 ? jaune(u, v) : null));
        vx.boite(-1, 9, -1, 1, 13, 1, "#6B4A1E");
        vx.boite(-1, 13, -1, 0, 14, 0, "#3E2A10");
        for (const [x, z] of [[-6, -2], [5, 1], [-3, -6]]) vx.boite(x, 4, z, x + 1, 6, z + 1, "#7A5A16");
      },
    },
    {
      id: "bandana-sabreur", nom: "Bandana du sabreur aux trois lames", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Noué sur le front avant chaque combat sérieux. Ne lui demande pas son chemin.",
      forme3d: (vx) => {
        calotte(vx, (x, y, z) => ((x + z + y) % 3 ? "#1F6B3A" : "#17552D"), 5);
        vx.boite(-1, 4, -7, 1, 7, -5, "#17552D");
        vx.boite(-2, 2, -7, -1, 5, -6, "#1F6B3A");
        vx.boite(1, 1, -7, 2, 5, -6, "#1F6B3A");
      },
    },
    {
      id: "chapeau-renne", nom: "Chapeau du petit médecin renne", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Rose, avec sa croix blanche et des bois qui dépassent. Les compliments ne lui font aucun effet, bien sûr.",
      forme3d: (vx) => {
        bord(vx, 8, 6.2, "#E86AA6");
        vx.boite(-4, 9, -4, 4, 14, 4, (x, y) => (y === 9 ? "#3A6FD8" : "#F27DB3"));
        vx.boite(-1, 10, 4, 1, 14, 5, "#FFFFFF");
        vx.boite(-2, 11, 4, 2, 13, 5, "#FFFFFF");
        for (const s of [-1, 1]) {
          const x = s > 0 ? 4 : -5;
          cone(vx, [x + 0.5, 10, 0], [x + 0.5 + s * 4, 15, 0], 0.8, 0.5, "#8A5A2B");
          cone(vx, [x + 0.5 + s * 2, 12.5, 0], [x + 0.5 + s * 2.5, 16, 1], 0.6, 0.4, "#8A5A2B");
        }
      },
    },
    {
      id: "bandeau-ninja", nom: "Bandeau du village caché", rarete: "commun", acces: "libre", categorie: "Mangas",
      description: "Le tissu bleu et sa plaque gravée d'une spirale : la marque des ninjas de ton village.",
      forme3d: (vx) => {
        for (let y = 5; y <= 6; y++) {
          for (let x = -5; x <= 4; x++) vx.mettre(x, y, -5, "#1E3A78"), vx.mettre(x, y, 4, "#1E3A78");
          for (let z = -5; z <= 4; z++) vx.mettre(-5, y, z, "#1E3A78"), vx.mettre(4, y, z, "#1E3A78");
        }
        vx.boite(-3, 4, 5, 3, 8, 6, (x, y) => ((x === -1 || x === 0) && (y === 5 || y === 6) ? "#7A8590" : "#C9CED6"));
        vx.boite(-1, 2, -7, 1, 6, -6, "#1E3A78");
      },
    },
    {
      id: "cheveux-copieur", nom: "Cheveux du ninja copieur", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Argentés, en bataille et penchés sur le côté, le bandeau baissé sur un œil.",
      forme3d: (vx) => {
        calotte(vx, "#C9CED6", 5);
        for (const [a, b, r] of [[[-3, 8, 0], [-9, 14, -1], 2.2], [[0, 8, -1], [-5, 15, -2], 2.2], [[2, 8, 1], [-2, 15, 0], 2], [[-1, 7, -4], [-6, 12, -7], 2], [[3, 8, -3], [1, 13, -6], 1.8]])
          cone(vx, a, b, r, 0.4, (t) => (t > 0.7 ? "#EEF1F5" : "#B9BEC8"));
        for (let x = -5; x <= 4; x++) vx.mettre(x, 4 + (x < 0 ? 0 : 1), 5, "#1E3A78");
        vx.boite(-4, 3, 5, 0, 5, 6, "#1E3A78");
      },
    },
    {
      id: "cheveux-jeune-chasseur", nom: "Cheveux du jeune chasseur", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Noirs, dressés vers le ciel en grandes pointes qui virent au vert au bout. Deux âges : le gamin qui cherche son père, ou l'adulte, la crinière en pointes jusqu'aux genoux.",
      styles: [
        { id: "enfant", nom: "Enfant" },
        { id: "adulte", nom: "Adulte" },
      ],
      forme3d: (vx, st) => {
        const adulte = st && st.id === "adulte";
        // un noir franc, à peine de grain, et le vert seulement au bout des pointes
        const noir = (x, y, z) => (mod(x * 7 + y * 3 + z * 5, 17) === 0 ? "#22262C" : "#121418");
        const pointe = (t, x, y, z) => (t > 0.9 ? "#2F7A43" : t > 0.78 ? "#1E4A2C" : noir(x, y, z));
        // le crâne : le dessus, les côtés jusqu'aux oreilles et l'arrière ; le front reste dégagé
        calotte(vx, noir, adulte ? 1 : 4, true);
        for (let x = -5; x <= 4; x++) vx.mettre(x, 7, 4, noir(x, 7, 4));
        // la nuque, couverte jusqu'au cou
        for (let y = 1; y <= 3; y++) for (let x = -5; x <= 4; x++) vx.mettre(x, y, -5, noir(x, y, -5));
        // les grandes pointes, épaisses à la base, dressées vers le ciel et un peu vers l'arrière,
        // en trois rangs (devant, au milieu, derrière), et deux plus courtes sur les côtés
        const k = adulte ? 1.25 : 1;
        const loin = (b, a) => b.map((v, i) => a[i] + (v - a[i]) * k);
        for (const [a, b, r] of [
          [[-0.5, 8.5, -1], [-1.5, 18, -2], 2.8], [[-3, 8.5, -1], [-7, 15.5, -2], 2.4], [[2, 8.5, -1], [6, 15.5, -2], 2.4],
          [[-3, 8.5, 2], [-4.5, 15.5, 4], 2.2], [[-0.5, 8.5, 2.5], [-0.5, 16.5, 4.5], 2.3], [[2, 8.5, 2], [3.5, 15.5, 4], 2.2],
          [[-3, 8, -3.5], [-5.5, 15, -8], 2.3], [[-0.5, 8, -4], [-0.5, 16, -9], 2.4], [[2, 8, -3.5], [4.5, 15, -8], 2.3],
          [[-0.5, 5, -4.5], [-0.5, 9.5, -10.5], 2], [[-4.5, 6, 0], [-9, 11, 0.5], 1.7], [[3.5, 6, 0], [8, 11, 0.5], 1.7],
        ])
          cone(vx, a, loin(b, a), r, 0.35, pointe);
        if (!adulte) return;
        // l'adulte : une crinière en grandes pointes qui tombe dans le dos jusqu'aux genoux, et des
        // mèches le long des joues
        const criniere = (t, x, y, z) => (t > 0.92 ? "#1E4A2C" : noir(x, y, z));
        for (const [x, y, bx, by, bz, r] of [
          [-3.5, 6, -6.5, -14, -8, 2.6], [-1, 6, -2, -19, -8.5, 2.8], [1, 6, 2, -19, -8.5, 2.8], [3.5, 6, 6.5, -14, -8, 2.6],
          [-2.5, 3, -4.5, -21, -7.5, 2.4], [2.5, 3, 4.5, -21, -7.5, 2.4], [0, 2, 0, -23, -7, 2.5],
          [-5, 4, -9.5, -7, -6, 2], [4, 4, 9.5, -7, -6, 2],
        ])
          cone(vx, [x, y, -5.5], [bx, by, bz], r, 0.4, criniere);
        for (const x of [-5.5, 4.5]) cone(vx, [x, 5, 2.5], [x + (x < 0 ? -0.8 : 0.8), -3, 2], 1.3, 0.3, criniere);
      },
    },
    {
      id: "chapeau-chimiste", nom: "Chapeau du professeur de chimie", rarete: "legendaire", acces: "points", categorie: "Séries",
      description: "Le petit chapeau noir à bord court de celui qui frappe à la porte. Dis mon nom.",
      forme3d: (vx) => {
        bord(vx, 8, 7, "#141414", 4);
        vx.boite(-4, 8, -4, 4, 11, 4, (x, y) => (y === 8 ? "#2A2A2A" : "#1C1C1C"));
        vx.boite(-3, 11, -3, 3, 12, 3, "#141414");
        vx.enlever(-2, 11, -2, 2, 12, 2);
      },
    },
    {
      id: "gavroche-lames", nom: "Casquette du gang des lames", rarete: "epique", acces: "points", categorie: "Séries",
      description: "La gavroche en tweed et ses lames de rasoir cousues dans la visière. Par ordre des…",
      forme3d: (vx) => {
        const tweed = (x, y, z) => ((x + z) % 2 ? "#5E5A52" : (x * z) % 3 === 0 ? "#45423C" : "#6E6A60");
        calotte(vx, tweed, 7);
        vx.boite(-5, 9, -5, 4, 10, 3, tweed);
        vx.boite(-5, 8, 5, 4, 9, 7, tweed);
        for (const x of [-4, -1, 2]) vx.mettre(x, 8, 7, "#D9DDE3");
      },
    },
    {
      id: "couronne-glaces", nom: "Couronne du roi des glaces", rarete: "mythique", acces: "loterie", categorie: "Séries",
      description: "Des pics de glace qui poussent tout autour du crâne. L'hiver est arrivé.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) if (x === -5 || x === 4 || z === -5 || z === 4) vx.mettre(x, 7, z, "#8EC9E8");
        let i = 0;
        for (let x = -5; x <= 4; x += 3) for (let z = -5; z <= 4; z += 3) {
          if (!(x === -5 || x === 4 || z === -5 || z === 4)) continue;
          const h = 3 + (i++ % 3) * 2;
          cone(vx, [x + 0.5, 8, z + 0.5], [x * 1.1 + 0.5, 8 + h, z * 1.1 + 0.5], 0.9, 0.2, (t) => (t > 0.6 ? "#F2FBFF" : "#9AD4F2"));
        }
      },
    },
    {
      id: "fedora-archeologue", nom: "Fedora de l'archéologue", rarete: "legendaire", acces: "points", categorie: "Films",
      description: "Feutre brun usé par l'aventure, bord relevé, ruban noir. Ça appartient à un musée !",
      forme3d: (vx) => {
        // le bord : un anneau net autour de la tête, cassé vers le bas devant, relevé derrière
        const feutre = (x, y, z) => ((x * 3 + z * 5 + y) % 7 === 0 ? "#7E5532" : "#6A4426");
        bord(vx, 8, 7.4, (x, z) => feutre(x, 8, z), 4.6);
        for (let x = -5; x <= 4; x++) vx.mettre(x, 7, 6, "#6A4426"), vx.mettre(x, 7, 7, "#5E3C20");
        for (let x = -5; x <= 4; x++) vx.mettre(x, 9, -7, "#7E5532"), vx.mettre(x, 9, -8, "#6A4426");
        for (const x of [-7, 6]) for (let z = -3; z <= 2; z++) vx.mettre(x, 9, z, "#7E5532");
        // la calotte, plus haute que le chimiste, son ruban noir et le creux sur le dessus
        vx.boite(-4, 8, -4, 4, 13, 4, (x, y, z) => (y === 9 ? (x === 2 && z === 3 ? "#3A2A1A" : "#1A1410") : feutre(x, y, z)));
        vx.enlever(-1, 12, -3, 1, 13, 3);
        // les deux pincements à l'avant de la calotte
        vx.enlever(-4, 12, 3, -3, 13, 4), vx.enlever(3, 12, 3, 4, 13, 4);
        vx.enlever(-4, 11, 3, -3, 12, 4), vx.enlever(3, 11, 3, 4, 12, 4);
        // le nœud du ruban, sur le côté gauche
        vx.boite(4, 9, -1, 5, 10, 1, "#1A1410");
      },
    },
    {
      id: "casque-gladiateur", nom: "Casque du gladiateur", rarete: "legendaire", acces: "loterie", categorie: "Films",
      description: "Bronze, grille sur les yeux et grande crête : l'arène entière scande ton nom.",
      visage: true,
      forme3d: (vx) => {
        const bronze = (x, y, z) => ((x + y + z) % 5 === 0 ? "#E0B062" : "#B07A32");
        calotte(vx, bronze, 0);
        visage(vx, (u, v) => (v >= 2 && v <= 5 && u >= 1 && u <= 6 ? ((u + v) % 2 ? "#2A1E10" : "#8A6A3A") : bronze(u, v, 0)), 4);
        bord(vx, 0, 6.4, "#9A6A28", 4);
        vx.boite(-1, 9, -6, 1, 13, 6, (x, y) => (y === 12 ? "#E0B062" : "#B07A32"));
        vx.boite(-1, 13, -5, 1, 14, 5, "#C62828");
      },
    },
    {
      id: "chapeau-sorcier-gris", nom: "Chapeau du magicien gris", rarete: "epique", acces: "points", categorie: "Films",
      description: "Pointu, large et cabossé par des siècles de route. Tu ne passeras pas.",
      forme3d: (vx) => {
        bord(vx, 8, 8, (x, z) => ((x + z) % 3 ? "#7E8288" : "#6A6E74"), 0);
        cone(vx, [-0.5, 9, -0.5], [-2.5, 21, -3.5], 4.6, 0.4, (t) => (t < 0.08 ? "#5A5E64" : "#868A90"));
      },
    },
    {
      id: "haut-de-forme-chocolatier", nom: "Haut-de-forme du chocolatier", rarete: "epique", acces: "points", categorie: "Films",
      description: "Velours prune et ruban doré, pour inviter le monde entier dans ta fabrique de friandises.",
      forme3d: (vx) => {
        bord(vx, 8, 7, "#3A1530");
        vx.boite(-4, 9, -4, 4, 16, 4, (x, y) => (y === 9 || y === 10 ? "#E8B738" : "#5A2148"));
        vx.boite(4, 10, -1, 5, 12, 1, "#E86AA6");
      },
    },
    {
      id: "casque-pilote-rebelle", nom: "Casque du pilote rebelle", rarete: "rare", acces: "points", categorie: "Films",
      description: "Orange et blanc, avec ses insignes : en position, prêt à attaquer la station.",
      forme3d: (vx) => {
        const coque = (x, y, z) => (y === 8 && Math.abs(x + 0.5) < 1.5 ? "#E8641E" : x === -5 || x === 4 ? (y % 2 ? "#E8641E" : "#FFFFFF") : "#F4F4F2");
        calotte(vx, coque, 1, true);
        vx.boite(-4, 7, 5, 4, 8, 7, "#2A2D33");
        for (const x of [-5, 4]) vx.boite(x, 2, -1, x + 1, 5, 2, "#E8641E");
        vx.boite(-1, 9, -3, 1, 10, 3, "#E8641E");
      },
    },
    {
      id: "citrouille", nom: "Citrouille sculptée", rarete: "rare", acces: "points", categorie: "Fêtes",
      description: "Toute la tête dans une citrouille au sourire édenté. Une lueur brille à l'intérieur.",
      visage: true,
      forme3d: (vx) => {
        const orange = (x, y, z) => (mod(x, 3) === 0 || mod(z, 3) === 0 ? "#D86A10" : "#F28C1E");
        calotte(vx, orange, -1);
        visage(vx, (u, v) => ((v === 2 || v === 3) && (u === 1 || u === 2 || u === 5 || u === 6) ? "#FFD84A" : v === 5 && u >= 1 && u <= 6 && u !== 3 ? "#FFD84A" : v === 6 && (u === 2 || u === 5) ? "#FFD84A" : orange(u, v, 0)));
        vx.boite(-1, 9, -1, 1, 11, 1, "#3F6B22");
        vx.boite(1, 10, -1, 3, 11, 0, "#5C8A2E");
      },
    },
    {
      id: "chapeau-champignon", nom: "Chapeau champignon", rarete: "commun", acces: "libre", categorie: "Nature",
      description: "Rouge à pois blancs, tout rond, tout mignon. Ne le mange pas.",
      forme3d: (vx) => {
        for (let y = 8; y <= 12; y++) {
          const r = [7.5, 7.2, 6.4, 5, 3][y - 8];
          vx.rond(y, r, (x, z) => (y === 8 ? "#F4E9D8" : (mod(x * 3 + z * 5 + y, 11) < 2 ? "#FFFFFF" : "#D62828")), 1, 0, 0);
        }
      },
    },
    {
      id: "bonnet-chat", nom: "Bonnet à oreilles de chat", rarete: "commun", acces: "libre", categorie: "Mignon",
      description: "Tout doux, avec deux oreilles pointues. Miaou.",
      forme3d: (vx) => {
        calotte(vx, (x, y) => (y === 6 ? "#E8E2D8" : "#6E6A7A"), 6);
        for (const x0 of [-5, 2]) {
          vx.boite(x0, 9, -1, x0 + 3, 10, 1, "#6E6A7A");
          vx.boite(x0 + 0.5, 10, -1, x0 + 2.5, 11, 1, "#6E6A7A");
          vx.mettre(x0 + 1, 11, 0, "#6E6A7A");
          vx.mettre(x0 + 1, 10, 1, "#F2A6C0");
        }
      },
    },
  ];

  // ───────────────────────── Masques ─────────────────────────
  const masques = [
    {
      id: "crane-brule", nom: "Crâne brûlé", rarete: "legendaire", acces: "points", categorie: "Original",
      description: "Un crâne passé par les flammes : l'os jauni, noirci par endroits, fendu de braises qui couvent encore, et deux orbites où brille une lueur orange.",
      forme3d: (vx) => {
        const bruit = (x, y, z) => mod(Math.floor(Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) * 1000), 1000) / 1000;
        // la brûlure en grandes plaques : forte sur le haut du crâne et le côté gauche, l'os resté clair ailleurs
        const champ = (x, y, z) => 0.28 * Math.sin(x * 0.6 + z * 0.45 + 1.3) + (y / 8) * 0.45 + ((x + 5) / 10) * 0.3 + bruit(x, y, z) * 0.12;
        const os = (x, y, z) => {
          const b = champ(x, y, z);
          const fissure = mod(x * 2 + y * 3 + z, 7) === 0 || mod(x - y * 2 + z * 3, 9) === 0;
          if (b > 0.66 && fissure) return bruit(x, y, z) > 0.5 ? "#FF7A1A" : "#E04A0A"; // les braises dans les fentes
          if (b > 0.8) return "#1A120C";
          if (b > 0.7) return "#3A281C";
          if (b > 0.6) return "#6E5036";
          return y <= 1 ? "#CDBB96" : bruit(x, y, z) > 0.8 ? "#D8C8A4" : "#ECE0C4";
        };
        // toute la tête : le crâne
        calotte(vx, os, 0);
        // le visage (u de 0 à 7, v de 0 en haut à 7 au menton) : deux orbites rondes et profondes
        const orbite = (u, v) => {
          const w = u > 3 ? 7 - u : u; // l'orbite droite, en miroir de la gauche
          return (v === 2 && (w === 1 || w === 2)) || ((v === 3 || v === 4) && w <= 2);
        };
        visage(vx, (u, v) => {
          const x = -4 + u, y = 7 - v;
          const w = u > 3 ? 7 - u : u;
          if (orbite(u, v)) return w === 1 && v === 3 ? "#FFB020" : (w === 1 && v === 4) || (w === 2 && v === 3) ? "#E0560E" : "#0E0806";
          if ((v === 5 && (u === 3 || u === 4)) || (v === 6 && (u === 3 || u === 4))) return "#0E0806"; // le nez
          if (v === 7) return u === 0 || u === 7 ? "#CDBB96" : u % 2 ? "#E6DABE" : "#2A1C12"; // les dents et leurs creux
          return os(x, y, 4);
        });
        // le relief, autour des orbites sans les cacher : l'arcade, les pommettes, la mâchoire et ses dents
        for (let x = -5; x <= 4; x++) vx.mettre(x, 6, 5, os(x, 6, 5));
        for (const x of [-5, -4, -3, 2, 3, 4]) vx.mettre(x, 2, 5, os(x, 2, 5));
        for (let x = -3; x <= 2; x++) vx.mettre(x, 0, 5, mod(x, 2) ? "#E6DABE" : "#2A1C12");
        for (const x of [-4, 3]) vx.mettre(x, 0, 5, "#CDBB96"), vx.mettre(x, 1, 5, "#CDBB96");
      },
    },
    {
      id: "masque-lunatique", nom: "Masque du lunatique", rarete: "mythique", acces: "loterie", categorie: "Jeux vidéo",
      description: "Un cœur violet hérissé de pointes, et deux yeux qui fixent la lune qui tombe.",
      forme3d: (vx) => {
        visage(vx, (u, v) => ((v === 3 || v === 4) && (u === 1 || u === 2 || u === 5 || u === 6) ? (u === 2 || u === 5 ? "#E01B24" : "#FCE04A") : v >= 6 && (u <= 1 || u >= 6) ? null : (u + v) % 3 ? "#7B2FA8" : "#5A1F80"));
        // le cœur bombé : plus épais au centre, les yeux enfoncés, des arcades orange en relief autour
        const OEIL = [-3, -2, 1, 2];
        for (let x = -5; x <= 4; x++)
          for (let y = 0; y <= 7; y++) {
            if (y < 2 && (x < -3 || x > 2)) continue;
            const d = Math.hypot((x + 0.5) / 5.2, (y - 4) / 4.4);
            const oeil = (y === 3 || y === 4) && OEIL.includes(x);
            const arcade = !oeil && y >= 2 && y <= 5 && OEIL.some((o) => Math.abs(o - x) <= 1) && (y === 5 || y === 2 || x === -4 || x === -1 || x === 0 || x === 3);
            let h = d < 0.45 ? 3 : d < 0.8 ? 2 : 1;
            if (oeil) h = 1;
            if (arcade) h = Math.max(h, 3);
            for (let k = 0; k < h; k++) {
              const devant = k === h - 1;
              let c = "#5A1F80";
              if (devant) c = oeil ? (x === -2 || x === 1 ? "#E01B24" : "#FCE04A") : arcade ? (y === 5 ? "#E8641E" : "#C2410C") : (x * 3 + y) % 5 === 0 ? "#9B4DCA" : "#7B2FA8";
              vx.mettre(x, y, 5 + k, c);
            }
          }
        for (const [x, y, dx, dy] of [[-5, 7, -1, 1], [4, 7, 1, 1], [-6, 4, -1, 0.2], [5, 4, 1, 0.2], [-2, 8, -0.3, 1], [1, 8, 0.3, 1], [-0.5, 0, 0, -1]])
          cone(vx, [x + 0.5, y + 0.5, 5.5], [x + 0.5 + dx * 3.5, y + 0.5 + dy * 3.5, 5.5], 0.7, 0.2, "#FCE04A");
      },
    },
    {
      id: "masque-renard-joyeux", nom: "Masque du renard joyeux", rarete: "rare", acces: "points", categorie: "Jeux vidéo",
      description: "Jaune vif, grandes oreilles et sourire espiègle : la boutique de masques en raffole.",
      forme3d: (vx) => {
        visage(vx, (u, v) => ((v === 3) && (u === 1 || u === 2 || u === 5 || u === 6) ? "#141414" : v === 6 && u >= 2 && u <= 5 ? "#141414" : "#F7C433"), 5);
        vx.boite(-2, 1, 6, 2, 3, 7, "#F7C433");
        vx.boite(-1, 2, 7, 1, 3, 8, "#141414");
        for (const x0 of [-4, 2]) {
          vx.boite(x0, 8, 5, x0 + 2, 11, 6, "#F7C433");
          vx.mettre(x0 + (x0 < 0 ? 1 : 0), 9, 6, "#B5541E");
          vx.boite(x0 + (x0 < 0 ? 0 : 1), 11, 5, x0 + (x0 < 0 ? 1 : 2), 12, 6, "#F7C433");
        }
      },
    },
    {
      id: "lunettes-long-nez", nom: "Lunettes du tireur au long nez", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Les lunettes de tir relevées sur le front, et un nez… remarquable. Le plus brave des guerriers des mers, paraît-il.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) vx.mettre(x, 7, 4, "#6B4A2B");
        for (const x0 of [-4, 1]) vx.boite(x0, 6, 5, x0 + 3, 8, 6, (x, y) => (y === 7 && (x === x0 + 1) ? "#9FE7FF" : "#C9A040"));
        vx.boite(-1, 2, 5, 1, 4, 6, "#C98B5A");
        vx.boite(-1, 2, 6, 0, 3, 12, "#C98B5A");
      },
    },
    {
      id: "masque-escouade", nom: "Masque de l'escouade de l'ombre", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Porcelaine blanche et traits rouges d'un animal : personne ne connaît le visage des gardes de l'ombre.",
      forme3d: (vx) => {
        visage(vx, (u, v) => ((v === 3 || v === 4) && (u === 1 || u === 2 || u === 5 || u === 6) ? "#141414" : (u === 0 || u === 7) && v >= 2 && v <= 5 ? "#C4151D" : v === 1 && u >= 2 && u <= 5 ? "#C4151D" : "#F4F1EA"), 5);
        vx.boite(-1, 1, 6, 1, 4, 7, "#F4F1EA");
        vx.boite(-1, 1, 7, 1, 2, 8, "#C4151D");
        for (const x of [-4, 3]) vx.boite(x, 8, 5, x + 1, 10, 6, "#F4F1EA");
      },
    },
    {
      id: "masque-spirale", nom: "Masque à la spirale orange", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Une spirale qui s'enroule jusqu'à un seul trou pour l'œil droit. Il prétend être un gentil garçon.",
      forme3d: (vx) => {
        const spirale = (u, v) => {
          const dx = u - 4.5;
          const dy = v - 3.5;
          const a = Math.atan2(dy, dx);
          const r = Math.hypot(dx, dy);
          return mod(Math.round(r * 1.6 - a * 0.8), 3) === 0 ? "#B5420E" : "#F27A1E";
        };
        visage(vx, (u, v) => (u === 5 && (v === 3 || v === 4) ? "#141414" : spirale(u, v)), 5);
        boule(vx, [0, 4, 4.5], 4.3, (t, x, y, z) => (z < 5 ? null : spirale(x + 4, 7 - y)));
      },
    },
    {
      id: "cagoule-copieur", nom: "Cache-visage du ninja copieur", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Le tissu sombre qui cache le nez et la bouche. Personne n'a jamais vu ce qu'il y a dessous.",
      forme3d: (vx) => {
        visage(vx, (u, v) => (v >= 4 ? "#1E2A4A" : null));
        for (let y = 0; y <= 3; y++) for (let z = -5; z <= 4; z++) vx.mettre(-5, y, z, "#1E2A4A"), vx.mettre(4, y, z, "#1E2A4A");
        for (let y = 0; y <= 3; y++) for (let x = -5; x <= 4; x++) vx.mettre(x, y, -5, "#1E2A4A");
        vx.boite(-1, 2, 5, 1, 4, 6, "#1E2A4A");
      },
    },
    {
      id: "maquillage-magicien", nom: "Maquillage du magicien farceur", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Une étoile sur une joue, une larme sur l'autre. Il adore les cartes, et les adversaires prometteurs.",
      forme3d: (vx) => {
        // l'étoile et la larme, sur les joues (sous les yeux), et la bouche fardée
        for (const [u, v] of [[1, 5], [0, 6], [1, 6], [2, 6], [1, 7]]) vx.mettre(-4 + u, 7 - v, 4, "#C2185B");
        for (const [u, v] of [[6, 5], [6, 6], [5, 6], [6, 7]]) vx.mettre(-4 + u, 7 - v, 4, "#1E88E5");
        vx.boite(-1, 0, 4, 1, 1, 5, "#C2185B");
        // les yeux : un trait de fard sombre au-dessus, une pupille dorée en amande
        for (const u of [1, 2, 5, 6]) vx.mettre(-4 + u, 7 - 3, 4, "#2A1036");
        for (const u of [1, 6]) vx.mettre(-4 + u, 7 - 4, 4, "#F2F0F5");
        for (const u of [2, 5]) vx.mettre(-4 + u, 7 - 4, 4, "#E8B020");
      },
    },
    {
      id: "masque-peintre", nom: "Masque du braqueur moustachu", rarete: "legendaire", acces: "points", categorie: "Séries",
      description: "Blanc, moustache retroussée et sourire en coin : le masque du casse le plus célèbre de la télé. Ciao, bella.",
      forme3d: (vx) => {
        visage(vx, (u, v) => (v === 3 && (u === 1 || u === 2 || u === 5 || u === 6) ? "#141414" : v === 6 && u >= 2 && u <= 5 ? "#B3121B" : v === 1 && (u <= 2 || u >= 5) ? "#2A2A2A" : "#F4F1EA"), 5);
        for (const s of [-1, 1]) {
          vx.boite(s < 0 ? -3 : 0, 2, 6, s < 0 ? 0 : 3, 3, 7, "#141414");
          vx.mettre(s < 0 ? -4 : 3, 3, 6, "#141414");
          vx.mettre(s < 0 ? -4 : 3, 4, 6, "#141414");
        }
        vx.boite(-1, 3, 6, 1, 5, 7, "#E8E2D6");
      },
    },
    {
      id: "masque-fleur-monstre", nom: "Masque du monstre fleur", rarete: "mythique", acces: "loterie", categorie: "Séries",
      description: "Une tête qui s'ouvre en cinq pétales pleins de dents. Il vient du monde à l'envers.",
      forme3d: (vx) => {
        visage(vx, (u, v) => ((u + v) % 3 === 0 ? "#F2D7C8" : "#8E1B2A"), 5);
        const petales = [[0, 1], [0.95, 0.31], [0.59, -0.81], [-0.59, -0.81], [-0.95, 0.31]];
        for (const [dx, dy] of petales) {
          const a = [dx * 2 - 0.5 + 0.5, 4 + dy * 2, 5.5];
          const b = [dx * 7 + 0.5 - 0.5, 4 + dy * 7, 9];
          cone(vx, a, b, 1.8, 1.2, (t, x, y, z) => (z >= 7 && (x + y) % 2 === 0 ? "#F2EEE5" : "#6E5A54"));
        }
      },
    },
    {
      id: "masque-conspirateur", nom: "Masque du révolutionnaire", rarete: "epique", acces: "points", categorie: "Films",
      description: "Teint pâle, joues roses, fine moustache et barbiche : souvenez-vous du 5 novembre.",
      forme3d: (vx) => {
        // le masque est posé sur le visage (z = 4, comme le calque du skin) ; le relief juste devant
        // (la moustache et la barbiche aussi sur le masque : elles restent visibles sans mod)
        visage(vx, (u, v) => (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6) ? "#141414" : v === 3 && (u === 1 || u === 2 || u === 5 || u === 6) ? "#2A2A2A" : v === 5 && (u === 0 || u === 7) ? "#E89AA6" : v === 6 && u >= 1 && u <= 6 ? "#141414" : v === 7 && (u === 3 || u === 4) ? "#141414" : "#F4EEE2"), 4);
        // les sourcils, la fine moustache retroussée et la barbiche, en relief
        vx.boite(-3, 4, 5, -1, 5, 6, "#2A2A2A"), vx.boite(1, 4, 5, 3, 5, 6, "#2A2A2A");
        vx.boite(-3, 1, 5, 3, 2, 6, "#141414");
        vx.mettre(-4, 2, 5, "#141414"), vx.mettre(3, 2, 5, "#141414");
        vx.boite(-1, 2, 5, 1, 4, 6, "#E8DED0");
        vx.boite(-1, -1, 5, 1, 1, 6, "#141414");
      },
    },
    {
      id: "tete-poisson", nom: "Tête du poisson pêcheur", rarete: "epique", acces: "points", categorie: "Jeux vidéo",
      description: "Orange, de grosses lèvres et des yeux ronds sur les côtés. Il pêche, mais on ne sait pas quoi.",
      visage: true,
      forme3d: (vx) => {
        const orange = (x, y) => (y < 3 ? "#F7D6B8" : "#F28C1E");
        calotte(vx, orange, -1);
        visage(vx, (u, v) => orange(u, 7 - v));
        vx.boite(-3, 0, 5, 3, 3, 7, (x, y) => (y === 1 ? "#B5420E" : "#F27A6E"));
        for (const x of [-6, 5]) {
          vx.boite(x, 5, 0, x + 1, 8, 3, "#FFFFFF");
          vx.mettre(x, 6, 2, "#141414");
        }
        vx.boite(-1, 9, -4, 1, 12, 3, "#F2A21E");
      },
    },
    {
      id: "tete-lapin-pillard", nom: "Tête du lapin pillard", rarete: "rare", acces: "points", categorie: "Jeux vidéo",
      description: "Un masque de lapin en peluche aux sourcils froncés et aux grandes oreilles. Plus menaçant qu'il n'en a l'air.",
      visage: true,
      forme3d: (vx) => {
        const brun = (x, y, z) => ((x + y + z) % 4 === 0 ? "#6E4A30" : "#8A603E");
        calotte(vx, brun, -1);
        visage(vx, (u, v) => ((v === 3 || v === 4) && (u === 1 || u === 2 || u === 5 || u === 6) ? (v === 3 ? "#141414" : "#E01B24") : v >= 5 && u >= 2 && u <= 5 ? "#F2E6D8" : brun(u, v, 0)));
        vx.boite(-1, 2, 5, 1, 3, 6, "#E89AA6");
        for (const x0 of [-4, 2]) {
          vx.boite(x0, 9, -1, x0 + 2, 15, 1, brun);
          vx.boite(x0 + (x0 < 0 ? 1 : 0), 10, 1, x0 + (x0 < 0 ? 2 : 1), 14, 2, "#F2C6CE");
        }
      },
    },
    {
      id: "masque-plongee", nom: "Masque de plongée et tuba", rarete: "commun", acces: "libre", categorie: "Sports",
      description: "Une vitre bien ronde et le tuba qui dépasse : prêt à explorer le récif.",
      forme3d: (vx) => {
        vx.boite(-4, 3, 5, 4, 7, 6, (x, y) => (x === -4 || x === 3 || y === 3 || y === 6 ? "#1E88E5" : "#BFF6FF"));
        for (let z = -5; z <= 4; z++) vx.mettre(-5, 5, z, "#1E88E5"), vx.mettre(4, 5, z, "#1E88E5");
        for (let x = -5; x <= 4; x++) vx.mettre(x, 5, -5, "#1E88E5");
        vx.boite(4, 1, 4, 5, 2, 6, "#F2C230");
        vx.boite(5, 1, 3, 6, 11, 4, "#F2C230");
        vx.boite(5, 11, 3, 6, 12, 4, "#E64A19");
      },
    },
    {
      id: "masque-soudeur", nom: "Masque de soudeur", rarete: "rare", acces: "points", categorie: "Métiers",
      description: "Le grand masque qui descend sous le menton, sa vitre teintée et son harnais. Les étincelles peuvent venir : Create a besoin de toi.",
      forme3d: (vx) => {
        // la visière descend plus bas que la tête (sous le menton), la vitre teintée devant les yeux
        vx.boite(-5, -3, 5, 5, 8, 6, (x, y) => (y >= 3 && y <= 4 && x >= -3 && x <= 2 ? (y === 4 && x === -3 ? "#3E6B52" : "#1E3A2A") : (y === 2 || y === 5) && x >= -4 && x <= 3 ? "#2A2D33" : (x + y) % 5 === 0 ? "#3A3F45" : "#4A5058"));
        // le bord bombé en bas, et les côtés qui couvrent les joues
        vx.boite(-5, -3, 6, 5, -2, 7, "#3A3F45");
        for (const x of [-6, 5]) vx.boite(x, -2, 3, x + 1, 7, 6, "#3A3F45");
        // le harnais autour de la tête et sur le dessus
        for (let z = -5; z <= 2; z++) vx.mettre(-6, 5, z, "#2A2D33"), vx.mettre(5, 5, z, "#2A2D33");
        for (let x = -6; x <= 5; x++) vx.mettre(x, 5, -6, "#2A2D33");
        vx.boite(-5, 8, -1, 5, 9, 5, "#2A2D33");
      },
    },
  ];

  // ───────────────────────── Dans le dos ─────────────────────────
  const ailes = [
    {
      id: "bouclier-foret", nom: "Bouclier de bois de la forêt", rarete: "rare", acces: "points", categorie: "Jeux vidéo",
      description: "Un bouclier taillé dans de vieilles planches, aux bords usés et ébréchés, le bois fendillé par les années, une feuille rouge peinte au milieu. Il ne pare pas tout, mais il a fait ses preuves.",
      forme3d: (vx) => {
        bandouliere(vx, "#5D4037");
        // les planches : chacune a sa hauteur et ses éclats en haut et en bas (le bord n'est pas droit)
        const hautPlanche = [9, 10, 11, 11, 10, 11, 10, 9, 8, 7];
        const basPlanche = [2, 1, 0, 0, 0, 0, 0, 1, 1, 2];
        const BOIS = ["#7A5634", "#6A4A2C", "#866040", "#5C3F25"];
        for (let x = -5; x <= 4; x++) {
          const i = x + 5;
          for (let y = basPlanche[i]; y <= hautPlanche[i]; y++) {
            // le bord : le bois usé, plus clair, tout autour
            const bord = x === -5 || x === 4 || y === basPlanche[i] || y === hautPlanche[i] || (i > 0 && y > hautPlanche[i - 1]) || (i < 9 && y > hautPlanche[i + 1]);
            // les fentes du bois, et les joints entre les planches
            const fente = !bord && (mod(x * 7 + y * 3, 13) === 0 || mod(x * 3 - y * 5, 17) === 0);
            const joint = !bord && (x === -2 || x === 2) && mod(y, 4) !== 0;
            // la feuille peinte : grande, d'un rouge vif et uni, cerclée de noir pour se détacher du
            // bois, avec sa nervure et sa tige
            const dansFeuille = (px, py) => Math.abs(px + 0.5) <= 3.1 - Math.abs(py - 5.5) * 0.55 && Math.abs(py - 5.5) <= 3.6;
            const feuille = dansFeuille(x, y);
            const contour = feuille && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !dansFeuille(x + a, y + b));
            const nervure = feuille && !contour && x === -1;
            const tige = x === -1 && (y === 1 || y === 2) && !feuille;
            let c = BOIS[mod(i + (y >> 2), 4)];
            if (joint) c = "#4A3220";
            if (fente) c = "#3A2616";
            if (feuille) c = contour ? "#1E0E06" : nervure ? "#7A1010" : "#E8352A";
            if (tige) c = "#1E0E06";
            if (bord) c = mod(x + y, 2) ? "#A07A52" : "#8C6844";
            vx.mettre(x, y, -5, c);
            vx.mettre(x, y, -4, bord ? "#6E5034" : "#4E3520");
          }
        }
        // l'épaisseur du bois : le pourtour avance d'un cran (le bord biseauté)
        for (let x = -5; x <= 4; x++) {
          const i = x + 5;
          vx.mettre(x, hautPlanche[i], -6, "#8C6844");
          vx.mettre(x, basPlanche[i], -6, "#7A5A3A");
        }
        for (let y = 2; y <= 8; y++) vx.mettre(-5, y, -6, "#8C6844"), vx.mettre(4, y, -6, "#7A5A3A");
      },
    },
    epee({
      id: "epee-foret", nom: "Petite épée de la forêt", rarete: "rare", acces: "points", categorie: "Jeux vidéo",
      description: "Une courte lame d'acier à la garde dorée, juste à la taille d'un jeune aventurier. À la ceinture ou dans le dos.",
      formes: ["ceinture", "dos"],
      cuir: "#5D4037", boucle: "#C9A227", taille: 0.7,
      lame: ["#E3E8EE", "#AEB8C2"], garde: ["#C9A227", 1.6], poignee2: ["#3E6B2E", "#2E4F22"], pommeau: "#C9A227", largeur: 0.7, poignee: 3,
    }),
    {
      id: "ocarina", nom: "Ocarina", rarete: "epique", acces: "points", categorie: "Jeux vidéo",
      description: "Une flûte de céramique bleu profond, lisse et brillante, en forme de patate douce, avec ses trous et son bec cerclé d'or. Quelques notes, et le temps semble s'arrêter.",
      forme3d: (vx) => {
        // l'ocarina dans son repère : u le long (0 au bout rond, 8 vers le bec), v en largeur,
        // w en épaisseur (w = 1 : le dessus, où sont les trous)
        const forme = new Map();
        for (let u = 0; u <= 8; u++) {
          // bombé : 6 de large et 4 d'épaisseur au plus gros, et il s'affine sans trou jusqu'au bec
          const k = Math.sqrt(Math.max(0, 1 - ((u - 3.8) / 5.2) ** 2)) * (1 - 0.25 * (u / 8));
          const a = 3.3 * k, b = 2.0 * k;
          for (let v = -3; v <= 2; v++)
            for (let w = -2; w <= 1; w++) {
              const p = ((v + 0.5) / a) ** 2 + ((w + 0.5) / b) ** 2;
              if (p <= 1) forme.set(u + "," + v + "," + w, p);
            }
        }
        // les trous : deux rangées sur le dessus, deux pour les pouces dessous
        const TROUS = new Set(["1,-2", "3,-2", "5,-2", "1,1", "3,1", "5,1", "2,-1", "6,0"]);
        const couleur = (u, v, w, p) => {
          const dessus = !forme.has(u + "," + v + "," + (w + 1));
          const dessous = !forme.has(u + "," + v + "," + (w - 1));
          if (dessus && w >= 0 && TROUS.has(u + "," + v)) return "#0A1238";
          if (dessous && (u === 3 || u === 5) && (v === -1 || v === 0)) return "#0A1238";
          if (dessus && p < 0.35) return "#6E98F0"; // le reflet de l'émail
          if (w >= 0) return p < 0.7 ? "#3C64D4" : "#2A4CB8";
          return p < 0.7 ? "#24409C" : "#18307C";
        };
        const poser = (vers) => {
          for (const [cle, p] of forme) {
            const [u, v, w] = cle.split(",").map(Number);
            vx.mettre(...vers(u, v, w), couleur(u, v, w, p));
          }
          // le bec : un petit tube qui sort au bout étroit, cerclé d'or
          for (const [u, c] of [[9, "#E8B738"], [10, "#2A4CB8"], [11, "#2A4CB8"]]) for (const v of [-1, 0]) vx.mettre(...vers(u, v, 0), c);
          vx.mettre(...vers(11, -1, 0), "#0A1238"); // l'entrée du souffle
        };
        // couché à l'horizontale en travers du dos, le bec vers l'épaule gauche, le dessus vers
        // l'extérieur ; derrière le dos (z ≤ -4), il passe derrière les bras sans les toucher
        bandouliere(vx, "#8D6E63");
        poser((u, v, w) => [u - 6, 6 + v, -4 - (w + 2)]);
      },
    },
    {
      id: "bouclier-royaume", nom: "Bouclier du royaume", rarete: "legendaire", acces: "points", categorie: "Jeux vidéo",
      description: "Les cinq boucliers du héros, d'une aventure à l'autre : l'écu bleu nuit du royaume et son oiseau rouge, le petit bouclier de bois de la forêt, le bouclier miroir cerclé d'or, le bouclier rond du héros des vents et le bouclier antique aux lignes de lumière.",
      styles: [
        { id: "origine", nom: "Écu du royaume" },
        { id: "bois", nom: "Bouclier de bois de la forêt" },
        { id: "miroir", nom: "Bouclier miroir" },
        { id: "heros-vents", nom: "Bouclier du héros des vents" },
        { id: "antique", nom: "Bouclier antique" },
      ],
      forme3d: (vx, st) => bouclierHeros(vx, (st && st.id) || "origine"),
    },
    {
      id: "paravoile", nom: "Paravoile replié", rarete: "rare", acces: "points", categorie: "Jeux vidéo",
      description: "La toile rouge et blanche pliée sur son armature de bois, prête à t'emporter du haut des falaises.",
      forme3d: (vx) => {
        bretelles(vx, "#5D4037");
        tube(vx, [-6, 11, -5], [6, 11, -5], 0.6, 0.6, () => "#8D6E63");
        for (let x = -5; x <= 4; x++) for (let y = 2; y <= 11; y++) vx.mettre(x, y, -3 - (y > 6 ? 1 : 0), (x + y) % 4 < 2 ? "#C62828" : "#F4EEE2");
      },
    },
    {
      id: "sac-lama", nom: "Sac du lama festif", rarete: "epique", acces: "points", categorie: "Jeux vidéo",
      description: "Une piñata de lama violette et ses franges colorées, sur le dos, de profil : elle tourne la tête vers la gauche, oreilles dressées. Elle contient sûrement des surprises.",
      forme3d: (vx) => {
        bretelles(vx, "#4A148C");
        const frange = (x, y) => ["#8E24AA", "#AB47BC", "#4FC3F7", "#FDD835", "#EC407A"][mod(y, 5)];
        // le corps, de profil sur le dos (x de -4 à 1), et sa petite queue à droite
        auDos(vx, -4, 2, 2, 8, 4, (x, y) => frange(x, y));
        vx.boite(-5, 6, -5, -4, 8, -4, frange);
        // le long cou, à gauche du dos (côté gauche du joueur : x positif), en arrière de la tête du joueur
        vx.boite(0, 8, -7, 2, 12, -5, frange);
        // la tête : elle regarde vers la gauche, le museau qui dépasse et le nez sombre
        vx.boite(0, 12, -7, 3, 15, -5, frange);
        vx.boite(3, 12, -7, 5, 14, -5, (x, y) => (y === 12 ? "#F3E5F5" : frange(x, y)));
        for (const z of [-7, -6]) {
          vx.mettre(4, 13, z, "#141414"); // le nez
          vx.mettre(2, 14, z, "#141414"); // les yeux, un de chaque côté
          vx.mettre(0, 15, z, "#EC407A"); // les oreilles dressées
        }
        // les quatre pattes
        for (const x of [-4, 0]) for (const z of [-6, -4]) vx.mettre(x, 1, z, "#8E24AA"), vx.mettre(x, 0, z, "#6A1B9A");
      },
    },
    {
      id: "parapluie-planeur", nom: "Parapluie de la victoire", rarete: "legendaire", acces: "vote", categorie: "Jeux vidéo",
      description: "Replié en travers du dos : il ne s'ouvre que pour les vainqueurs. Ou pour la pluie.",
      forme3d: (vx) => {
        bandouliere(vx, "#2A2A2A");
        tube(vx, [-6, -3, -4], [5, 15, -4], 1.2, 1, (t) => (t < 0.1 ? "#E8B738" : (Math.round(t * 30) % 2 ? "#1E88E5" : "#FFFFFF")));
        tube(vx, [5, 15, -4], [6.5, 17.5, -4], 0.4, 0.4, () => "#2A2A2A");
        tube(vx, [-6, -3, -4], [-7, -4.5, -4], 0.5, 0.5, () => "#E8B738");
      },
    },
    epee({
      id: "trois-sabres", nom: "Les trois sabres du chasseur de pirates", rarete: "mythique", acces: "loterie", categorie: "Mangas",
      description: "Trois katanas à la ceinture : un blanc, un noir, un rouge. Le troisième se tient entre les dents.",
      formes: ["ceinture", "dos"],
      cuir: "#1F6B3A",
      boucle: "#E8B738",
      garde: ["#E8B738", 1.4],
      poignee: 3.4,
      largeur: 0.6,
      epaisseur: 0.6,
      lames: [
        { fourreau: ["#F4F4F2", "#C9A040"], poignee2: ["#F4F4F2", "#3A3A3A"] },
        { fourreau: ["#141414", "#C62828"], poignee2: ["#141414", "#7A1D1D"] },
        { fourreau: ["#8A1E1E", "#E8B738"], poignee2: ["#1E3A8A", "#141414"] },
      ],
    }),
    {
      id: "drapeau-pirate", nom: "Drapeau de l'équipage", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "La tête de mort qui sourit sous un chapeau de paille : hisse les couleurs de ton équipage.",
      forme3d: (vx) => {
        // seulement le tissu, épinglé sur le dos (plus de mât ni de sangle)
        vx.boite(-4, 2, -3, 4, 10, -2, (x, y) => {
          const dx = x;
          const tete = Math.hypot(dx + 0.5, y - 6.5) < 2.2;
          if (y === 8 && dx >= -3 && dx <= 2) return "#F2C94C";
          if (tete) return (y === 7 && (dx === -1 || dx === 1)) ? "#141414" : "#F4F4F2";
          if ((y === 3 && (dx === -3 || dx === 2)) || (y === 4 && (dx === -2 || dx === 1))) return "#F4F4F2";
          return "#141414";
        });
      },
    },
    {
      id: "rouleau-invocation", nom: "Rouleau d'invocation géant", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Le grand parchemin roulé en travers du dos. Mords ton pouce, pose la main, et voilà ton crapaud.",
      forme3d: (vx) => {
        bandouliere(vx, "#7A1D1D");
        tube(vx, [-7, 0, -4.8], [7, 12, -4.8], 2.2, 1.9, (t) => (t < 0.08 || t > 0.92 ? "#7A1D1D" : t > 0.45 && t < 0.55 ? "#C62828" : "#EFE6CF"));
      },
    },
    {
      id: "eventail-tempete", nom: "Éventail de la tempête", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "L'immense éventail replié, ses trois lunes violettes prêtes à déchaîner le vent.",
      forme3d: (vx) => {
        bandouliere(vx, "#4E342E");
        tube(vx, [-5, -4, -4.5], [4, 16, -4.5], 1.8, 0.9, (t, x, y) => (Math.abs(t - 0.3) < 0.05 || Math.abs(t - 0.5) < 0.05 || Math.abs(t - 0.7) < 0.05 ? "#7B2FA8" : t > 0.9 ? "#5D4037" : "#F4F1EA"));
      },
    },
    {
      id: "gourde-sable", nom: "Gourde de sable", rarete: "legendaire", acces: "loterie", categorie: "Mangas",
      description: "La grande gourde de terre cuite, pleine d'un sable qui protège son porteur… et pas que.",
      forme3d: (vx) => {
        bandouliere(vx, "#8A1E1E");
        boule(vx, [-0.5, 3.5, -6.5], 4.2, (t, x, y) => ((x + y) % 5 === 0 ? "#B08A58" : "#C9A270"));
        boule(vx, [-0.5, 10, -5.5], 3, (t, x, y) => ((x + y) % 5 === 0 ? "#B08A58" : "#C9A270"));
        vx.boite(-1, 12, -6, 1, 15, -4, "#8A6A3A");
      },
    },
    {
      id: "canne-peche", nom: "Canne à pêche du jeune chasseur", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "La canne qui ne le quitte jamais, son fil et son bouchon rouge. Elle sert à tout, même à se battre.",
      forme3d: (vx) => {
        bandouliere(vx, "#2E7D32");
        tube(vx, [-5, -4, -3.8], [6, 20, -3.8], 0.5, 0.5, (t) => (t < 0.18 ? "#2E7D32" : t < 0.2 ? "#C9CED6" : "#8D6E63"));
        boule(vx, [-3.5, -1, -4.5], 1.2, "#9AA0AA");
        for (let y = 20; y >= 9; y--) vx.mettre(7, y, -4, "#E8E8E8");
        vx.boite(6, 7, -5, 8, 9, -3, (x, y) => (y === 8 ? "#E01B24" : "#FFFFFF"));
      },
    },
    {
      id: "sabre-lumiere", nom: "Sabre de lumière", rarete: "legendaire", acces: "points", categorie: "Films",
      description: "Une poignée d'argent et une lame d'énergie pure. Choisis ta couleur… et ton camp.",
      styles: [
        { id: "bleu", nom: "Lame bleue", lame: "#4FC3F7" },
        { id: "vert", nom: "Lame verte", lame: "#69F06A" },
        { id: "ceinture", nom: "Éteint, à la ceinture", forme: "ceinture" },
        { id: "rouge", nom: "Lame rouge", lame: "#FF3B3B", acces: "jetons" },
        { id: "jaune", nom: "Lame jaune", lame: "#FFE45C", acces: "jetons" },
        { id: "violet", nom: "Lame violette", lame: "#B57BFF", acces: "vote" },
      ],
      forme3d: (vx, s) => {
        const poignee = (t, x, y) => (t > 0.85 ? "#2A2D33" : (x + y) % 2 ? "#3A3F45" : "#C9CED6");
        if (s.forme === "ceinture") {
          ceinture(vx, "#2A2A2A", "#9AA0AA");
          tube(vx, [4.6, -3, -1], [4.6, 3, 2.5], 0.7, 0.7, poignee);
          return;
        }
        bandouliere(vx, "#2A2A2A");
        tube(vx, [-6.5, -4, -4.2], [3, 10, -4.2], 0.7, 0.7, (t) => (t < 0.9 ? s.lame : "#FFFFFF"));
        tube(vx, [-6, -3.3, -4.2], [2.5, 9.3, -4.2], 0.2, 0.2, () => "#FFFFFF");
        tube(vx, [3, 10, -4.2], [5.8, 14.2, -4.2], 0.75, 0.75, poignee);
      },
    },
    {
      id: "pack-proton", nom: "Sac à protons", rarete: "epique", acces: "points", categorie: "Films",
      description: "Le générateur de flux sur le dos et le canon à la hanche. Qui tu vas appeler ?",
      forme3d: (vx) => {
        bretelles(vx, "#2A2A2A");
        auDos(vx, -4, 0, 4, 11, 4, (x, y, z) => (y === 10 || y === 0 ? "#3A3F45" : (x + y) % 6 === 0 ? "#E01B24" : "#6E7480"));
        vx.boite(-3, 2, -7, 0, 6, -6, "#2A2D33");
        vx.boite(1, 7, -7, 3, 9, -6, "#E8B738");
        tube(vx, [3, 2, -7], [5, -1, -1], 0.5, 0.5, () => "#141414");
        tube(vx, [5, -1, -1], [5, 3, 3], 0.7, 0.7, () => "#4A5058");
      },
    },
    {
      id: "savon-rose", nom: "Le savon rose", rarete: "legendaire", acces: "loterie", categorie: "Films",
      description: "Un énorme pain de savon rose sur le dos. Première règle : on n'en parle pas.",
      forme3d: (vx) => {
        bretelles(vx, "#E86AA6");
        auDos(vx, -4, 1, 4, 11, 4, (x, y, z) => (z === -6 && (x === -4 || x === 3 || y === 1 || y === 10) ? "#D9507F" : z === -6 && y === 6 && x >= -2 && x <= 1 ? "#C2406E" : "#F27DB3"));
        for (const [x, y] of [[-3, 9], [2, 8], [-2, 3]]) vx.mettre(x, y, -7, "#FFFFFF");
      },
    },
    {
      id: "sac-baguettes", nom: "Sac à baguettes", rarete: "commun", acces: "libre", categorie: "France",
      description: "Un cabas en toile, et trois baguettes bien dorées qui dépassent. Tradition oblige.",
      forme3d: (vx) => {
        bretelles(vx, "#C9B48A");
        auDos(vx, -3, 1, 3, 8, 3, (x, y) => (y === 7 ? "#B09A70" : "#E8D9B4"));
        for (const [x, h, z] of [[-2, 11, -4], [0, 12, -5], [2, 10, -4]]) vx.boite(x, 6, z, x + 1, h, z + 1, (a, y) => (y % 3 === 0 ? "#F2D49A" : "#D49A44"));
      },
    },
    {
      id: "sac-aquarium", nom: "Sac aquarium", rarete: "epique", acces: "points", categorie: "Original",
      description: "Un vrai bocal sur le dos, avec de l'eau, des algues et un poisson rouge qui te suit partout.",
      forme3d: (vx) => {
        bretelles(vx, "#455A64");
        auDos(vx, -4, 1, 4, 11, 5, (x, y, z) => {
          if (x === -4 || x === 3 || y === 1 || y === 10 || z === -7) return "#B2EBF2";
          if (y <= 2) return "#E8D9B4";
          return null;
        });
        auDos(vx, -3, 2, 3, 10, 4, (x, y, z) => (y <= 2 ? "#E8D9B4" : "#4FB3E8"));
        vx.boite(-2, 5, -8, 0, 7, -7, "#FF7043");
        vx.mettre(0, 6, -8, "#FFAB91");
        vx.boite(2, 3, -8, 3, 8, -7, "#2E7D32");
      },
    },
    {
      id: "sac-pizza", nom: "Pile de pizzas", rarete: "rare", acces: "points", categorie: "Original",
      description: "Trois cartons de pizza ficelés sur le dos, encore chauds. Livraison en moins de trente minutes.",
      forme3d: (vx) => {
        bretelles(vx, "#5D4037");
        for (let i = 0; i < 3; i++) vx.boite(-5, 2 + i * 3, -9, 5, 4 + i * 3, -3, (x, y, z) => (y === 3 + i * 3 && (x + z) % 5 === 0 ? "#C62828" : "#E8D2A6"));
        vx.boite(-1, 2, -10, 1, 11, -9, "#8D6E63");
      },
    },
    {
      id: "fusee-dos", nom: "Fusée de poche", rarete: "epique", acces: "points", categorie: "Original",
      description: "Une petite fusée rouge et blanche, ses ailerons et son hublot. Destination : la Lune.",
      forme3d: (vx) => {
        bretelles(vx, "#37474F");
        cone(vx, [-0.5, 0, -6], [-0.5, 10, -6], 3, 2.8, (t) => (t > 0.45 && t < 0.6 ? "#E01B24" : "#F4F4F2"));
        cone(vx, [-0.5, 10, -6], [-0.5, 16, -6], 2.8, 0.3, "#E01B24");
        for (const [x, z] of [[-4, -6], [3, -6], [-1, -9]]) vx.boite(x, -1, z, x + 1, 3, z + 1, "#E01B24");
        vx.boite(-1, 6, -9, 1, 8, -8, "#4FC3F7");
        vx.boite(-1, -3, -7, 1, -1, -5, "#FF9800");
      },
    },
    epee({
      id: "epees-jumelles", nom: "Épées jumelles de l'épéiste noir", rarete: "mythique", acces: "loterie", categorie: "Mangas",
      description: "Une lame noire et une lame de cristal, croisées dans le dos. Le joueur solitaire ne se déconnecte jamais.",
      formes: ["dos"],
      cuir: "#141414",
      garde: ["#2A2A2A", 1.8],
      largeur: 0.8,
      lames: [
        { fourreau: ["#141414", "#3A3F45"], poignee2: ["#141414", "#2A2A2A"], pommeau: "#3A3F45" },
        { fourreau: ["#DFF4FF", "#7FA6FF"], poignee2: ["#7FA6FF", "#DFF4FF"], pommeau: "#BFF6FF" },
      ],
    }),
    epee({
      id: "sabre-pourfendeur", nom: "Sabre du pourfendeur de démons", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Une lame noire forgée dans un minerai qui absorbe le soleil, sa garde ajourée en fleur. Respire.",
      formes: ["ceinture", "dos"],
      cuir: "#1E5A3A",
      garde: ["#2A2A2A", 1.6],
      fourreau: ["#141414", "#C62828"],
      poignee2: ["#141414", "#E01B24"],
      largeur: 0.6,
    }),
  ];

  // ───────────────────────── Les épées refaites : de travers, dans leur fourreau ─────────────────────────
  const epeesRefaites = [
    epee({
      id: "claymore", nom: "Épée à deux mains", rarete: "rare", acces: "points", categorie: "Médiéval",
      description: "La grande lame des Highlands, en travers du dos dans son fourreau de cuir, la garde au-dessus de l'épaule.",
      cuir: "#4E342E", boucle: "#E3B341",
      garde: ["#E3B341", 3], fourreau: ["#5D4037", "#E3B341"], pommeau: "#E3B341", largeur: 1, taille: 1.1,
    }),
    epee({
      id: "epee-geante", nom: "Épée géante du mercenaire", rarete: "legendaire", acces: "points", categorie: "Clins d'œil",
      description: "Une lame aussi large qu'une porte, sans fourreau : elle ne rentrerait dans aucun. Énorme.",
      formes: ["dos"],
      cuir: "#3E2723",
      lame: ["#B0BEC5", "#78909C"], garde: ["#546E7A", 2.4], largeur: 2.4, epaisseur: 0.6, taille: 1.15, trous: [0.68, 0.7],
    }),
    epee({
      id: "epee-legende", nom: "Lame du héros légendaire", rarete: "mythique", acces: "loterie", categorie: "Clins d'œil",
      description: "La lame qui repousse le mal, sa garde en ailes bleues, dans son fourreau bleu nuit cerclé d'or. Seul un cœur pur la porte.",
      cuir: "#4E342E", boucle: "#E3B341",
      garde: ["#3949AB", 2.4], fourreau: ["#283593", "#E3B341"], poignee2: ["#3949AB", "#283593"], pommeau: "#E3B341", largeur: 0.9,
    }),
    epee({
      id: "fourreau", nom: "Fourreau du samouraï", rarete: "legendaire", acces: "points", categorie: "Japon",
      description: "Le katana dans son fourreau laqué : en travers du dos, ou glissé à la ceinture comme le veut la tradition.",
      cuir: "#7A1D1D",
      garde: ["#E8B738", 1.3], fourreau: ["#7A1D1D", "#E8B738"], poignee2: ["#F5F1E6", "#1B1B1F"], largeur: 0.65, poignee: 3.6,
    }),
  ];

  return { chapeaux, masques, ailes: [...ailes, ...epeesRefaites], remplace: epeesRefaites.map((e) => e.id) };
};
