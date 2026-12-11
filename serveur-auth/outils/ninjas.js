// L'univers des ninjas : masques, coiffures, objets de dos et manteaux en hommage à un grand manga
// de ninjas. Hommages seulement : aucun nom de personnage, de village ni de clan, aucun logo ni
// symbole officiel (les plaques frontales portent une spirale gravée inventée).
//
// Les variantes d'un même personnage sont de vrais modèles différents, pas des recolorations : le
// masque spirale, le masque de guerre aux ondes, le masque fêlé et les lunettes du gamin ; le masque
// de chat, d'oiseau et de renard de l'escouade de l'ombre ; quatre regards de clans…
//
// Tout est décrit en 3D (forme3d) ; le générateur en déduit le dessin du skin pour le jeu sans mod.
// Repères (pixels du skin) : tête x -4..3, y 0..7, z -4..3, le visage vers +z ; la coque du calque à
// 1 px autour (x = -5 ou 4, z = -5 ou 4, dessus y = 8). Un pixel du visage (u de 0 à 7 vu de face,
// v de 0 en haut à 7) est en x = -4 + u, y = 7 - v ; les yeux du skin sont vers v = 3..4.
// Corps : x -4..3, y 0..11, z -2..1, le dos à z ≤ -3. Une cape : face(u, v), 10 × 16.
"use strict";

const { tube } = require("./armes");
const { deTravers, sangle } = require("./formes");

/** Les couleurs du tissu d'un bandeau : seul le tissu change, la plaque reste en métal. */
const TISSUS = [
  ["bleu", "Tissu bleu", "#1E3A78"], ["noir", "Tissu noir", "#1C1F2A"], ["rouge", "Tissu rouge", "#9E1B22"],
  ["vert", "Tissu vert", "#2E6B34"], ["violet", "Tissu violet", "#4B2A7A"], ["orange", "Tissu orange", "#D9661E"],
  ["rose", "Tissu rose", "#D45A92"], ["gris", "Tissu gris", "#5A606B"], ["blanc", "Tissu blanc", "#E4E4E4"],
];
/** Les styles d'un bandeau, la couleur `premier` en tête. */
const stylesTissu = (premier) => [...TISSUS.filter((t) => t[0] === premier), ...TISSUS.filter((t) => t[0] !== premier)].map(([id, nom, tissu]) => ({ id, nom, tissu }));

const mod = (a, n) => ((a % n) + n) % n;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const X = (u) => -4 + u;
const Y = (v) => 7 - v;

/** Un cône de a à b, du rayon r0 au rayon r1, sans écraser l'existant ; couleur(t, x, y, z). */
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
const boule = (vx, [cx, cy, cz], r, c) => cone(vx, [cx, cy, cz], [cx, cy, cz + 0.01], r, r, c);

/** Un dessin sur le visage, à la profondeur z : f(u, v) → couleur ou null. */
function visage(vx, f, z = 4) {
  for (let v = 0; v < 8; v++)
    for (let u = 0; u < 8; u++) {
      const c = f(u, v);
      if (c) vx.mettre(X(u), Y(v), z, c);
    }
}
/** Un anneau tout autour de la tête (la coque) à la hauteur y ; `devant` : aussi sur le visage. */
function anneau(vx, y, c, devant = true) {
  const col = (x, z) => (typeof c === "function" ? c(x, z) : c);
  for (let x = -5; x <= 4; x++) {
    vx.mettre(x, y, -5, col(x, -5));
    if (devant) vx.mettre(x, y, 4, col(x, 4));
  }
  for (let z = -4; z <= 3; z++) vx.mettre(-5, y, z, col(-5, z)), vx.mettre(4, y, z, col(4, z));
}
/** Une calotte de cheveux : le dessus, et le tour de la tête de y = bas (y = basArriere derrière)
 *  jusqu'à 7, sans le visage : tous les cheveux du skin sont recouverts. */
function calotte(vx, c, bas = 4, basArriere = bas) {
  const col = (x, y, z) => (typeof c === "function" ? c(x, y, z) : c);
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, 8, z, col(x, 8, z));
  for (let y = Math.min(bas, basArriere); y <= 7; y++) {
    for (let x = -5; x <= 4; x++) if (y >= basArriere) vx.mettre(x, y, -5, col(x, y, -5));
    for (let z = -4; z <= 4; z++) {
      const b = z < -1 ? basArriere : bas;
      if (y >= b) vx.mettre(-5, y, z, col(-5, y, z)), vx.mettre(4, y, z, col(4, y, z));
    }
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
}/** Une teinte de cheveux en trois tons, avec du grain. */
const meches = ([sombre, base, clair]) => (x, y, z) => (mod(x * 7 + y * 3 + z * 5, 13) === 0 ? clair : mod(x * 3 + y * 5 + z, 11) === 0 ? sombre : base);
/** La frange : f(u) → nombre de rangées de cheveux sur le front, pour chaque colonne du visage. */
function frange(vx, f, c) {
  for (let u = 0; u < 8; u++) for (let v = 0; v < f(u); v++) vx.mettre(X(u), Y(v), 4, c(X(u), Y(v), 4));
}

/** La plaque frontale : le métal gravé d'une spirale (inventée), ses rivets, sur le bandeau. */
const GRAVURE = new Set(["3,0", "4,0", "5,0", "2,1", "5,1", "3,2", "4,2"]);
function plaqueFrontale(vx, { tissu, metal = "#C9CED6", grave = "#6E7780", rivet = "#8A949E", rayure = null, haut = 0, cornes = null }) {
  // le bandeau tout autour de la tête, sur 2 rangées
  for (const v of [haut + 1, haut + 2]) anneau(vx, Y(v), tissu);
  // la plaque, de u = 1 à 6, sur 3 rangées, devant (z = 4) et en relief (z = 5)
  for (let v = 0; v < 3; v++)
    for (let u = 1; u <= 6; u++) {
      const coin = (u === 1 || u === 6) && (v === 0 || v === 2);
      let c = coin ? rivet : GRAVURE.has(`${u},${v}`) ? grave : metal;
      if (rayure && v === 1) c = rayure;
      vx.mettre(X(u), Y(v + haut), 4, c);
      vx.mettre(X(u), Y(v + haut), 5, c);
    }
  if (cornes) for (const x of [-3, 2]) vx.boite(x, Y(haut) + 1, 5, x + 1, Y(haut) + 3, 6, cornes);
  // les deux pans noués derrière la tête
  vx.boite(-2, 2, -6, -1, 6, -5, tissu);
  vx.boite(0, 1, -6, 1, 5, -5, tissu);
  vx.boite(-1, 5, -6, 0, 7, -5, tissu);
}

/** Les yeux d'un regard : eye(du, dv) → couleur pour chaque œil (2 × 2 ou 3 × 3), sur le visage. */
function regard(vx, taille, eye) {
  const debuts = taille === 3 ? [0, 5] : [1, 5];
  const v0 = taille === 3 ? 2 : 3;
  for (const [i, u0] of debuts.entries())
    for (let dv = 0; dv < taille; dv++)
      for (let du = 0; du < taille; du++) {
        // le second œil est le miroir du premier
        const c = eye(i === 0 ? du : taille - 1 - du, dv, i);
        if (c) vx.mettre(X(u0 + du), Y(v0 + dv), 4, c);
      }
}

module.exports = () => {
  const C = (h) => hex(h);

  // ═══════════════════════════════ MASQUES ═══════════════════════════════
  // le masque spirale et ses variantes : l'orange, celui de la guerre, le fêlé ; et les lunettes
  // la spirale en pixels, autour du trou de l'œil (2, 3) : des anneaux carrés ouverts, chacun
  // décalé du précédent, qui s'enroulent vers l'extérieur
  const SPIRALE = ["LLLLLLL.", "L.....L.", "L.LLL.L.", "L...L.L.", "L...L.L.", "LLLLL.L.", "......L.", "LLLLLLL."];
  const spirale = (u, v, fond, ligne) => (SPIRALE[v][u] === "L" ? ligne : fond);
  // les ondes du masque de guerre : deux anneaux autour de l'œil gauche (5, 3)
  const ondes = (u, v) => {
    const d = Math.max(Math.abs(u - 5), Math.abs(v - 3));
    return d === 2 || (d === 4 && u >= 2) ? "#8C8C99" : v === 7 ? "#CFCAC0" : "#ECE8E0";
  };
  /** Un masque bombé qui couvre tout le visage : `motif(u, v)` ; `trous` : les yeux (u, v → couleur
   *  du fond du trou) ; `garde(u, v)` : les pixels que le masque couvre (tous par défaut). */
  function masqueBombe(vx, motif, trous, garde = () => true, cote = null) {
    const trou = (u, v) => trous.find(([a, b]) => a === u && b === v);
    visage(vx, (u, v) => (!garde(u, v) ? null : trou(u, v) ? trou(u, v)[2] : motif(u, v)), 4);
    // le bombé : une couche sur presque tout, une seconde au centre
    const coin = (u, v, a, b) => (u === a || u === b) && (v === a || v === b);
    visage(vx, (u, v) => (garde(u, v) && !trou(u, v) && !coin(u, v, 0, 7) ? motif(u, v) : null), 5);
    visage(vx, (u, v) => (garde(u, v) && !trou(u, v) && u >= 1 && u <= 6 && v >= 1 && v <= 6 && !coin(u, v, 1, 6) && !trous.some(([a, b]) => Math.max(Math.abs(a - u), Math.abs(b - v)) <= 1) ? motif(u, v) : null), 6);
    // les bords du masque qui épousent les joues
    if (cote) for (let y = 0; y <= 7; y++) for (const z of [3, 4]) {
      if (garde(0, 7 - y)) vx.mettre(-5, y, z, cote);
      if (garde(7, 7 - y)) vx.mettre(4, y, z, cote);
    }
  }

  const masques = [
    {
      // les trois masques du même personnage sont désormais trois formes (styles) d'un seul masque ;
      // les teintes (Ombre, Givre, Or…) s'ajoutent derrière (stylesCouleur)
      id: "masque-spirale", nom: "Masque à la spirale orange", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Trois masques en un : le masque orange bombé et sa spirale qui s'enroule jusqu'au trou de l'œil droit, le masque blanc de la grande guerre et ses ondes gravées, et ce même masque brisé dont il ne reste que la moitié.",
      styles: [
        { id: "spirale", nom: "Spirale orange" },
        { id: "guerre-ondes", nom: "Masque de guerre aux ondes" },
        { id: "fele", nom: "Masque fêlé" },
      ],
      stylesCouleur: true,
      forme3d: (vx, s) => {
        if (s && s.id === "guerre-ondes") {
          masqueBombe(vx, ondes, [[2, 3, "#C4151D"], [5, 3, "#9C7AE0"]], (u, v) => v < 7 || (u >= 2 && u <= 5), "#D9D4CA");
          // une petite arête au milieu du front
          vx.boite(-1, 7, 6, 1, 8, 7, "#D9D4CA");
          return;
        }
        if (s && s.id === "fele") {
          const coupe = [4, 4, 3, 4, 5, 4, 3, 3];
          const fele = new Set(["1,1", "2,2", "3,2", "1,5", "2,6", "3,4", "0,3"]);
          masqueBombe(vx, (u, v) => (fele.has(`${u},${v}`) ? "#4A4A55" : u === coupe[v] ? "#BDB8AE" : "#ECE8E0"), [[2, 3, "#C4151D"]], (u, v) => u <= coupe[v], "#D9D4CA");
          // des éclats qui se détachent du bord cassé
          vx.mettre(X(5), Y(4), 6, "#ECE8E0");
          vx.mettre(X(4), Y(6), 6, "#BDB8AE");
          return;
        }
        masqueBombe(vx, (u, v) => spirale(u, v, "#F08020", "#8C3008"), [[2, 3, "#C01010"]], undefined, "#D06018");
      },
    },    {
      id: "lunettes-gamin", nom: "Lunettes orange du gamin", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Les grosses lunettes de protection orange du gamin qui rêvait d'être chef : deux verres bleutés dans leur cerclage, tenus par une sangle autour de la tête.",
      forme3d: (vx) => {
        anneau(vx, Y(3), "#2B2B33", false);
        for (const u0 of [0, 4])
          for (let dv = 0; dv < 4; dv++)
            for (let du = 0; du < 4; du++) {
              const verre = (du === 1 || du === 2) && (dv === 1 || dv === 2);
              const c = verre ? (du === 1 && dv === 1 ? "#E6F7FF" : "#7FC8F0") : dv === 0 ? "#F59A3A" : "#E06A14";
              vx.mettre(X(u0 + du), Y(2 + dv), 4, c);
              vx.mettre(X(u0 + du), Y(2 + dv), 5, c);
              if (!verre) vx.mettre(X(u0 + du), Y(2 + dv), 6, dv === 0 ? "#F59A3A" : "#C25A10");
            }
      },
    },
    {
      id: "masque-escouade", nom: "Masque de chat de l'escouade", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Porcelaine blanche, oreilles pointues et traits rouges d'un chat : personne ne connaît le visage des gardes de l'ombre.",
      forme3d: (vx) => {
        const rouge = new Set(["3,0", "4,0", "3,1", "4,1", "0,5", "1,5", "6,5", "7,5", "0,6", "7,6"]);
        masqueBombe(vx, (u, v) => (rouge.has(`${u},${v}`) ? "#C4151D" : "#F4F1EA"), [[1, 3, "#141414"], [2, 3, "#141414"], [5, 3, "#141414"], [6, 3, "#141414"]], undefined, "#E2DED4");
        // le museau et sa truffe
        vx.boite(-1, 2, 6, 1, 4, 7, "#F4F1EA");
        vx.boite(-1, 3, 7, 1, 4, 8, "#C4151D");
        // les oreilles pointues, l'intérieur rouge
        for (const x of [-4, 2]) {
          vx.boite(x, 8, 4, x + 2, 9, 6, "#F4F1EA");
          vx.boite(x, 9, 4, x + 2, 10, 6, (xx) => (xx === x ? "#F4F1EA" : "#C4151D"));
          vx.mettre(x + (x < 0 ? 0 : 1), 10, 5, "#F4F1EA");
        }
      },
    },
    {
      id: "masque-escouade-oiseau", nom: "Masque d'oiseau de l'escouade", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Le même blanc de porcelaine, mais un long bec pointu et des sourcils bleus : le garde qui voit tout d'en haut.",
      forme3d: (vx) => {
        const bleu = new Set(["0,2", "1,2", "2,2", "5,2", "6,2", "7,2", "3,6", "4,6"]);
        masqueBombe(vx, (u, v) => (bleu.has(`${u},${v}`) ? "#2E6FD8" : "#F4F1EA"), [[1, 3, "#141414"], [2, 3, "#141414"], [5, 3, "#141414"], [6, 3, "#141414"]], undefined, "#E2DED4");
        cone(vx, [0, 3.6, 6.5], [0, 2.2, 11], 1.4, 0.3, (t) => (t > 0.8 ? "#C9A86A" : "#ECE6D8"));
      },
    },
    {
      id: "masque-escouade-renard", nom: "Masque de renard de l'escouade", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Le museau effilé, les grandes oreilles et les flammes orangées sur les joues : le plus rusé des gardes de l'ombre.",
      forme3d: (vx) => {
        const orange = new Set(["0,4", "1,5", "0,5", "7,4", "6,5", "7,5", "3,0", "4,0", "3,1"]);
        masqueBombe(vx, (u, v) => (orange.has(`${u},${v}`) ? "#E0561B" : "#F4F1EA"), [[1, 3, "#141414"], [2, 3, "#C4151D"], [5, 3, "#C4151D"], [6, 3, "#141414"]], undefined, "#E2DED4");
        cone(vx, [0, 2.6, 6.5], [0, 1.8, 9.5], 1.7, 0.5, (t) => (t > 0.85 ? "#141414" : "#F4F1EA"));
        for (const x of [-4, 3]) cone(vx, [x + 0.5, 8, 4.5], [x + 0.5 + (x < 0 ? -1 : 1), 12, 4.5], 1.3, 0.3, (t) => (t > 0.6 ? "#E0561B" : "#F4F1EA"));
      },
    },
    {
      id: "cagoule-copieur", nom: "Cache-visage du ninja copieur", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Le tissu sombre et moulant qui cache le nez et la bouche, et fait le tour de la tête. Personne n'a jamais vu ce qu'il y a dessous.",
      forme3d: (vx) => {
        const tissu = (x, y) => (mod(x + y, 5) === 0 ? "#2A3A60" : "#1E2A4A");
        // il part sous les yeux (rangée du nez) : le regard reste bien visible, même vu d'en haut
        visage(vx, (u, v) => (v >= 5 ? tissu(u, v) : null), 4);
        for (let y = 0; y <= 2; y++) anneau(vx, y, (x, z) => tissu(x, y + z), false);
        // le nez sous le tissu, et le pli du tissu sur l'arête du nez
        vx.boite(-1, 1, 5, 1, 3, 6, "#1E2A4A");
        vx.boite(-3, 2, 5, 3, 3, 6, (x) => (x === -1 || x === 0 ? "#1E2A4A" : "#26355A"));
      },
    },
    {
      id: "bandages-brume", nom: "Bandages du démon de la brume", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Des bandes de tissu serrées sur le bas du visage et tout autour de la tête, avec un pan qui flotte : le démon de la brume ne montre jamais sa bouche.",
      forme3d: (vx) => {
        const bande = (a, b) => (mod(a + b * 2, 3) === 0 ? "#C8C8B4" : "#F0F0DC");
        // les bandes partent sous les yeux (rangée du nez) ; le relief seulement du nez au menton
        visage(vx, (u, v) => (v >= 5 ? bande(u, v) : null), 4);
        visage(vx, (u, v) => (v >= 6 && u >= 1 && u <= 6 ? bande(u, v) : null), 5);
        for (let y = 0; y <= 2; y++) anneau(vx, y, (x, z) => bande(x + z, y), false);
        // le pan de bandage qui pend sur le côté
        vx.boite(-6, -2, -2, -5, 2, -1, "#F0F0DC");
        vx.boite(-6, -4, -1, -5, -2, 0, "#C8C8B4");
      },
    },
    // ── les regards des clans (seulement les yeux) ──
    {
      id: "regard-ecarlate", yeux: true, nom: "Regard écarlate", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Des yeux rouges marqués de virgules noires : rien n'échappe à ce regard, qui copie tout ce qu'il voit.",
      forme3d: (vx) => regard(vx, 2, (du, dv) => ((du + dv) % 2 === 1 ? "#1A0303" : "#D01818")),
    },
    {
      id: "regard-kaleidoscope", yeux: true, nom: "Regard du kaléidoscope", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Le regard écarlate éveillé : de grands yeux rouges où tourne une étoile noire à trois branches.",
      forme3d: (vx) => {
        const etoile = ["RNR", "NNR", "RRN"];
        regard(vx, 3, (du, dv) => (etoile[dv][du] === "N" ? "#120202" : "#E01B1B"));
      },
    },
    {
      id: "regard-anneaux", yeux: true, nom: "Regard aux anneaux", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Des yeux violets traversés d'anneaux concentriques : le regard légendaire qui voit au-delà de la vie.",
      forme3d: (vx) => regard(vx, 3, (du, dv) => (du === 1 && dv === 1 ? "#3E2A78" : du === 1 || dv === 1 ? "#8E74D8" : "#C2B0F0")),
    },
    {
      id: "regard-pale", yeux: true, nom: "Regard pâle", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Des yeux blancs nacrés, sans pupille, et les veines qui gonflent aux tempes quand il voit à travers les murs.",
      forme3d: (vx) => {
        regard(vx, 2, (du, dv) => (du === 0 && dv === 0 ? "#FFFFFF" : "#DCD6EC"));
        for (const [u, v] of [[0, 2], [0, 3], [0, 4], [7, 2], [7, 3], [7, 4], [3, 2], [4, 2]]) vx.mettre(X(u), Y(v), 4, "#9C92B8");
      },
    },
    {
      id: "marques-ermite", yeux: true, nom: "Marques de l'ermite", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Le pigment orangé sur les paupières et des yeux de crapaud dorés, à la pupille en fente : la force de la nature est avec lui.",
      forme3d: (vx) => {
        for (const [u, v] of [[0, 2], [1, 2], [2, 2], [5, 2], [6, 2], [7, 2], [0, 3], [7, 3], [0, 4], [7, 4]]) vx.mettre(X(u), Y(v), 4, "#E0662B");
        regard(vx, 2, (du, dv) => (dv === 1 ? "#111111" : "#F2C94C"));
      },
    },
    {
      id: "moustaches-renard", nom: "Moustaches de chat", rarete: "commun", acces: "libre", categorie: "Mignon",
      description: "Trois longues moustaches blanches de chaque côté, qui partent des joues et dépassent de la tête, et une petite truffe rose. Miaou.",
      forme3d: (vx) => {
        // la truffe rose sur le nez, et la bouche du chat juste dessous
        vx.mettre(-1, 2, 5, "#F48FB1"), vx.mettre(0, 2, 5, "#F48FB1");
        vx.mettre(-1, 1, 4, "#5A3A3A"), vx.mettre(0, 1, 4, "#5A3A3A");
        // trois moustaches par joue, à hauteur de la bouche : elles partent du visage et dépassent
        // largement sur les côtés, légèrement en éventail
        for (const s of [-1, 1]) {
          // elles partent du bord des joues (et pas du milieu du visage) et dépassent de 5 px
          const x0 = s < 0 ? -5 : 4;
          for (const [dy, pente] of [[1, 0.4], [0, 0], [-1, -0.4]]) {
            for (let i = 0; i <= 5; i++) {
              const x = x0 + s * i;
              const y = 1 + dy + Math.round(pente * i);
              vx.mettre(x, y, i === 0 ? 5 : 4, i >= 4 ? "#D6D6D6" : "#F4F4F4");
            }
          }
        }
      },
    },
  ];

  // ═══════════════════════════════ CHAPEAUX (coiffures, bandeaux) ═══════════════════════════════
  const chapeaux = [
    {
      id: "bandeau-ninja", nom: "Bandeau du village caché", rarete: "commun", acces: "libre", categorie: "Mangas",
      description: "Le tissu noué derrière la tête, et sa plaque de métal rivetée, gravée d'une spirale : la marque des ninjas de ton village. Choisis la couleur du tissu, la plaque reste en métal.",
      styles: stylesTissu("bleu"),
      forme3d: (vx, st) => plaqueFrontale(vx, { tissu: (st && st.tissu) || "#1E3A78" }),
    },
    {
      id: "bandeau-deserteur", nom: "Bandeau rayé du déserteur", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Le même bandeau, sa gravure barrée d'un grand trait de lame : celui qui le porte a tourné le dos à son village. Choisis la couleur du tissu, la plaque reste en métal.",
      styles: stylesTissu("noir"),
      forme3d: (vx, st) => plaqueFrontale(vx, { tissu: (st && st.tissu) || "#1C1F2A", rayure: "#4A5260" }),
    },
    {
      id: "cheveux-ninja-blond", nom: "Cheveux du ninja blond", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Des mèches blondes en pointes dans tous les sens, et le bandeau bleu bien serré sur le front. Il ne revient jamais sur sa parole. Quatre coupes : en pointes avec ou sans bandeau, et la coupe du ninja, plus courte, la frange en pointes et les deux mèches le long des joues, avec ou sans bandeau.",
      styles: [
        { id: "origine", nom: "En pointes" },
        { id: "sans-bandeau", nom: "En pointes, sans bandeau" },
        { id: "coupe-ninja", nom: "Coupe du ninja" },
        { id: "coupe-ninja-sans-bandeau", nom: "Coupe du ninja, sans bandeau" },
      ],
      forme3d: (vx, st) => {
        const id = (st && st.id) || "origine";
        const bandeau = !id.endsWith("sans-bandeau");
        const c = meches(["#C98A10", "#F2B51E", "#FFE27A"]);
        const coul = (t, x, y, z) => (t > 0.75 ? "#FFE27A" : t < 0.1 ? "#C98A10" : c(x, y, z));
        calotte(vx, c, 3, 2);
        if (!id.startsWith("coupe-ninja")) {
          frange(vx, (u) => (u === 3 || u === 4 ? 1 : 2), c);
          for (const [a, b, r] of [
            [[0, 9, 0], [0, 15, -1], 2.2], [[-3, 9, 1], [-7, 14, 1], 2], [[3, 9, 1], [7, 14, 1], 2],
            [[-2, 9, -3], [-5, 14, -7], 2], [[2, 9, -3], [5, 14, -7], 2], [[0, 6, -6], [0, 9, -10], 1.8],
            [[-6, 7, -2], [-9, 9, -3], 1.5], [[5, 7, -2], [8, 9, -3], 1.5],
          ])
            cone(vx, a, b, r, 0.3, coul);
          for (const [x, z] of [[-3, 5], [0, 5], [2, 5]]) cone(vx, [x, 8, z], [x + (x < 0 ? -0.6 : 0.6), 5.5, z + 1.5], 1, 0.3, coul);
          if (bandeau) plaqueFrontale(vx, { tissu: "#1E3A78", haut: 1 });
          return;
        }
        // la coupe du ninja : plus courte et ramassée, des pointes qui montent et partent vers
        // l'arrière, les deux longues mèches qui descendent le long des joues
        frange(vx, () => 1, c);
        for (const [a, b, r] of [
          [[-2, 9, 0.5], [-3.5, 13.5, -1.5], 1.9], [[1, 9, 0.5], [2.5, 13.5, -1.5], 1.9], [[-0.5, 9, 2], [-0.5, 13, 2.5], 1.8],
          [[-3.5, 9, -3], [-6, 12.5, -6], 1.7], [[2.5, 9, -3], [5, 12.5, -6], 1.7], [[-0.5, 8, -4.5], [-0.5, 11, -8.5], 1.8],
          [[-0.5, 4.5, -5], [-0.5, 5.5, -8.5], 1.5], [[-5, 7, -1], [-8, 9, -2], 1.4], [[4, 7, -1], [7, 9, -2], 1.4],
          [[-4, 6, -4], [-7, 5, -7], 1.3], [[3, 6, -4], [6, 5, -7], 1.3],
        ])
          cone(vx, a, b, r, 0.3, coul);
        // les deux mèches le long des joues, jusqu'au menton
        for (const x of [-5, 4]) cone(vx, [x + 0.5, 6.5, 3.5], [x + 0.5 + (x < 0 ? -0.4 : 0.4), 1, 4.6], 1.1, 0.3, coul);
        if (bandeau) {
          plaqueFrontale(vx, { tissu: "#1E3A78", haut: 1 });
          // les pointes de la frange qui dépassent au-dessus du bandeau
          for (const x of [-3.5, -1, 1.5]) cone(vx, [x, 7.5, 4.5], [x + (x < 0 ? -0.4 : 0.4), 10.5, 6.5], 1.1, 0.3, coul);
        } else {
          // sans bandeau : la frange en pointes qui retombe sur le front
          for (const x of [-3, -1, 1, 3]) cone(vx, [x, 8, 4.5], [x + (x < 0 ? -0.3 : 0.3), 4.5, 5.6], 1.1, 0.3, coul);
        }
      },
    },
    {
      id: "cheveux-copieur", nom: "Cheveux du ninja copieur", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Argentés, en bataille et couchés sur le côté par le vent, le bandeau penché qui cache son œil gauche.",
      forme3d: (vx) => {
        const c = meches(["#9AA2AE", "#C9CED6", "#EEF1F5"]);
        calotte(vx, c, 3, 2);
        frange(vx, (u) => (u <= 2 ? 2 : 1), c);
        const coul = (t, x, y, z) => (t > 0.7 ? "#EEF1F5" : c(x, y, z));
        for (const [a, b, r] of [
          [[-3, 9, 0], [3, 15, -1], 2.3], [[0, 9, -2], [6, 15, -3], 2.2], [[2, 9, 1], [8, 14, 0], 2],
          [[-1, 8, -4], [4, 13, -9], 2], [[3, 8, -2], [9, 12, -4], 1.8], [[-4, 8, 2], [-2, 13, 3], 1.6],
        ])
          cone(vx, a, b, r, 0.3, coul);
        // le bandeau penché : sur le front à gauche, il descend sur l'œil à droite
        const TISSU = "#1E3A78";
        anneau(vx, Y(1), TISSU);
        anneau(vx, Y(2), TISSU);
        for (let u = 0; u < 8; u++) {
          const haut = u <= 3 ? 1 : 2;
          const bas = u <= 3 ? 2 : 4;
          for (let v = haut; v <= bas; v++) {
            const metal = u >= 1 && u <= 6;
            const c2 = !metal ? TISSU : (u === 1 && v === haut) || (u === 6 && v === bas) ? "#8A949E" : GRAVURE.has(`${u - (u <= 3 ? 0 : 1)},${v - haut}`) ? "#6E7780" : "#C9CED6";
            vx.mettre(X(u), Y(v), 4, c2);
            vx.mettre(X(u), Y(v), 5, c2);
          }
        }
        vx.boite(-2, 2, -6, -1, 6, -5, TISSU);
        vx.boite(0, 1, -6, 1, 5, -5, TISSU);
      },
    },
    {
      id: "coupe-vengeur", nom: "Coupe du vengeur", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Noire aux reflets bleus, de longues mèches qui encadrent le visage et des pointes dressées vers l'arrière. Il n'a qu'un seul but.",
      forme3d: (vx) => {
        const c = meches(["#141826", "#1C2033", "#2C3A66"]);
        calotte(vx, c, 2, 1);
        frange(vx, (u) => (u === 0 || u === 7 ? 6 : u === 1 || u === 6 ? 3 : 1), c);
        for (const u of [0, 7]) for (let v = 1; v <= 5; v++) vx.mettre(X(u), Y(v), 5, c(X(u), Y(v), 5));
        const coul = (t, x, y, z) => (t > 0.8 ? "#34406A" : c(x, y, z));
        for (const [a, b, r] of [
          [[-3, 7, -5], [-6, 10, -11], 1.9], [[0, 8, -5], [0, 12, -11], 2.1], [[3, 7, -5], [6, 10, -11], 1.9],
          [[-2, 5, -5], [-3, 6, -10], 1.5], [[2, 5, -5], [3, 6, -10], 1.5], [[0, 9, -3], [0, 13, -8], 1.8],
        ])
          cone(vx, a, b, r, 0.3, coul);
        vraiesMeches(vx, ["#0E111C", "#1C2033", "#34406A"]);
      },
    },
    {
      id: "cheveux-roses", nom: "Cheveux roses de la soigneuse", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Lisses, roses et jusqu'aux épaules, avec de fines mèches, le grand front dégagé et le bandeau porté comme un serre-tête. Ou sans le bandeau. Son poing est aussi fort que ses soins.",
      styles: [
        { id: "bandeau", nom: "Avec le bandeau" },
        { id: "sans-bandeau", nom: "Sans bandeau" },
      ],
      forme3d: (vx, st) => {
        const c = meches(["#EA92BE", "#F29BC4", "#F6B0D2"]);
        calotte(vx, c, 0, -3);
        frange(vx, (u) => (u <= 1 || u >= 6 ? 2 : 1), c);
        for (const u of [0, 7]) for (let v = 1; v <= 7; v++) vx.mettre(X(u), Y(v), 5, c(X(u), Y(v), 5));
        // un peu de texture, à peine : de fines mèches sur le dessus et dans le dos
        vraiesMeches(vx, ["#DA80AE", "#F29BC4", "#F8B8D8"]);
        if (st && st.id === "sans-bandeau") return;
        // le bandeau en serre-tête, sur le dessus, et sa plaque
        for (let x = -5; x <= 4; x++) vx.mettre(x, 9, 1, "#1E3A78"), vx.mettre(x, 9, 2, "#1E3A78");
        for (const x of [-5, 4]) for (let y = 6; y <= 8; y++) vx.mettre(x + (x < 0 ? -1 : 1), y, 1, "#1E3A78");
        vx.boite(-2, 10, 1, 2, 11, 3, (x) => (x === -2 || x === 1 ? "#8A949E" : "#C9CED6"));
      },
    },
    {
      id: "coupe-ananas", nom: "Coupe ananas du stratège", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Les cheveux tirés en arrière dans une queue haute en pointes, le bandeau frontal et sa plaque de métal, et deux petites boucles d'oreilles. Quelle galère…",
      forme3d: (vx) => {
        const c = meches(["#0A0B0E", "#16181D", "#2C3038"]);
        calotte(vx, c, 5, 3);
        frange(vx, () => 1, c);
        vx.boite(-2, 9, -4, 2, 10, 0, c);
        vx.boite(-1, 10, -3, 1, 11, -1, "#4A3A2A");
        for (const [b, r] of [[[0, 16, -3], 1.6], [[-3, 15, -4], 1.3], [[3, 15, -4], 1.3], [[0, 14, -7], 1.3], [[-2, 16, -1], 1.1], [[2, 16, -1], 1.1]])
          cone(vx, [0, 11, -2], b, r, 0.3, (t, x, y, z) => c(x, y, z));
        vx.mettre(-6, 3, 0, "#C9CED6");
        vx.mettre(5, 3, 0, "#C9CED6");
        // le bandeau frontal, noué derrière la tête, et sa plaque de métal gravée
        plaqueFrontale(vx, { tissu: "#1E3A78" });
      },
    },
    {
      id: "chapeau-paille-clochettes", nom: "Chapeau de paille à clochettes", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Le grand chapeau conique de paille tressée des voyageurs en manteau noir, ses bandes de papier blanc qui pendent tout autour et une clochette qui tinte.",
      forme3d: (vx) => {
        const paille = (x, z) => (mod(x + z, 2) === 0 ? "#D9B26A" : "#C49A52");
        for (const [y, r] of [[8, 7.5], [9, 6], [10, 4.8], [11, 3.6], [12, 2.4], [13, 1.2]]) vx.rond(y, r, paille, 1, 0, 0);
        // les bandes de papier, tout autour du bord (sauf devant les yeux)
        for (let a = 0; a < 360; a += 24) {
          const t = (a * Math.PI) / 180;
          if (Math.abs(Math.sin(t)) < 0.35 && Math.cos(t) > 0) continue;
          const x = Math.round(Math.sin(t) * 6.6 - 0.5);
          const z = Math.round(Math.cos(t) * 6.6 - 0.5);
          for (let y = 2; y <= 7; y++) vx.mettre(x, y, z, (y + a / 24) % 2 ? "#F4F4F4" : "#DCDCDC");
        }
        vx.boite(6, 6, -1, 8, 8, 1, "#E6B422");
      },
    },
    {
      id: "chapeau-chef-village", nom: "Chapeau du chef du village", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Le grand chapeau conique blanc et rouge du chef du village, et son voile blanc qui retombe sur la nuque. Le feu de la volonté, sur ta tête.",
      forme3d: (vx) => {
        const couches = [[8, 7], [9, 5.8], [10, 4.6], [11, 3.4], [12, 2.2], [13, 1]];
        for (const [y, r] of couches)
          vx.rond(y, r, (x, z, d) => {
            // le panneau rouge devant (seulement sur le bord de chaque couche), et sa petite flamme blanche
            if (z >= 1 && d >= r - 1 && Math.abs(x + 0.5) <= 2.6 && y >= 9 && y <= 10) return (y === 10 && x === 0) || (y === 9 && (x === -1 || x === 0)) ? "#F4F4F4" : "#C4151D";
            if (y >= 12) return "#C4151D";
            return mod(x + z + y, 6) === 0 ? "#E2E2E2" : "#F4F4F4";
          }, 1, 0, 0);
        // le voile : sur la nuque et les côtés
        for (let y = 2; y <= 7; y++) {
          for (let x = -5; x <= 4; x++) vx.mettre(x, y, -6, y === 2 ? "#C9C9C9" : "#EDEDED");
          for (let z = -5; z <= 0; z++) vx.mettre(-6, y, z, y === 2 ? "#C9C9C9" : "#EDEDED"), vx.mettre(5, y, z, y === 2 ? "#C9C9C9" : "#EDEDED");
        }
      },
    },
    {
      id: "cheveux-sage-crapauds", nom: "Crinière du sage aux crapauds", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Une crinière blanche en pointes qui tombe jusqu'au bas du dos, et le bandeau à cornes du grand sage. Il écrit des romans, aussi.",
      // Dessinée en grands volumes simples (calotte bombée, crinière en trois plaques qui se resserrent
      // vers le bas, mèches qui encadrent le visage) : Horizon (21 boîtes) la garde presque telle quelle.
      // Les pointes sont découpées au pixel près sur les bords, et le détail est dans les couleurs.
      forme3d: (vx) => {
        const REFLET = "#FFFFFF";
        const BLANC = "#ECECEC";
        const OMBRE = "#C8C8C8";
        const FONCE = "#A0A0A0";
        const pos = new Set();
        const mettre = (x, y, z) => pos.add(`${x},${y},${z}`);
        /** Un pavé de (x1, y1, z1) inclus à (x2, y2, z2) inclus. */
        const pave = (x1, y1, z1, x2, y2, z2) => {
          for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) for (let z = z1; z <= z2; z++) mettre(x, y, z);
        };
        // la calotte : le dessus bombé en trois étages, les côtés jusqu'aux oreilles, la nuque
        pave(-5, 8, -5, 4, 8, 4);
        pave(-4, 9, -5, 3, 9, 2);
        pave(-3, 10, -5, 2, 10, -1);
        pave(-5, 2, -5, -5, 7, 2);
        pave(4, 2, -5, 4, 7, 2);
        pave(-5, 0, -5, 4, 7, -5);
        // le front : une rangée au-dessus de la plaque, et deux longues mèches de 2 px qui encadrent
        // le visage jusqu'au menton
        pave(-4, 7, 4, 3, 7, 4);
        pave(-5, 0, 3, -5, 7, 4);
        pave(4, 0, 3, 4, 7, 4);
        // la crinière dans le dos : quatre plaques de plus en plus étroites et courtes vers l'arrière,
        // pour qu'elle ait du volume de profil. Le bas finit en grandes dents et le haut en crête de
        // triangles au-dessus de la tête : dans une même plaque, ces découpes ne coûtent aucune boîte
        // (ce sont des pixels transparents). Pas de pointes sur les bords : dans Horizon, elles se
        // projetteraient en « échelle » sur le côté de la boîte.
        const largeur = (y) => (y >= 2 ? 6 : y >= -4 ? 6 : y >= -8 ? 5 : 4);
        const DENTS = [-5, -2, 1, 4];
        const plaque = (z, haut, bas, retrait, dents, crete) => {
          for (let y = bas; y <= haut; y++) {
            const w = largeur(y) - retrait;
            for (let x = -w; x < w; x++) mettre(x, y, z);
          }
          for (let k = 1; k <= dents; k++) for (const cx of DENTS) for (let x = cx - (dents - k); x <= cx + (dents - k); x++) if (Math.abs(x + 0.5) < largeur(bas) - retrait) mettre(x, bas - k, z);
          for (let k = 1; k <= crete; k++) for (const cx of DENTS) for (let x = cx - (crete - k); x <= cx + (crete - k); x++) mettre(x, haut + k, z);
        };
        plaque(-6, 9, -9, 0, 3, 3);
        plaque(-7, 7, -8, 1, 2, 0);
        plaque(-8, 5, -6, 2, 1, 0);
        plaque(-9, 3, -4, 3, 0, 0);
        // deux grosses touffes sur les côtés, derrière les oreilles, qui gonflent la crinière
        pave(-6, -2, -5, -6, 6, -2);
        pave(5, -2, -5, 5, 6, -2);
        // les couleurs : des mèches de largeurs inégales séparées par un trait plus sombre (interrompu
        // par endroits), des reflets en haut, l'ombre qui gagne vers le bas et au bout des pointes
        const TRAITS = new Set([-6, -3, -1, 2, 4]); // les colonnes entre deux mèches, dans le dos
        const couleur = (x, y, z) => {
          const bas = Math.max(0, Math.min(1, (6 - y) / 16)); // 0 en haut, 1 tout en bas du dos
          const dos = z <= -5; // la nuque aussi : c'est elle que montre le skin sans mod
          const cote = (x <= -5 || x >= 4) && !dos && z < 4;
          if (dos && (y > 9 || y < -9 || Math.abs(x + 0.5) > largeur(y))) return y > 9 ? BLANC : OMBRE; // crête, dents, pointes
          if (y >= 8) {
            // le dessus : des mèches du front vers la nuque
            const trait = mod(x + 6, 3) === 0 && mod(z, 4) !== 1;
            return trait ? OMBRE : y >= 9 && mod(z * 2 + x, 7) === 0 ? REFLET : BLANC;
          }
          if (dos) {
            // la crinière : des mèches verticales
            const trait = TRAITS.has(x) && mod(y * 3 + x, 7) !== 0;
            if (trait) return bas > 0.5 ? FONCE : OMBRE;
            if (TRAITS.has(x - 1) && mod(y + 2 * x, 9) === 0 && bas < 0.55) return REFLET;
            return bas > 0.72 ? OMBRE : BLANC;
          }
          if (cote) {
            // les côtés : des mèches qui partent vers l'arrière et vers le bas
            const trait = mod(z - y, 3) === 0;
            return trait ? OMBRE : y <= 1 ? OMBRE : BLANC;
          }
          if (z === 4) return y <= 1 ? OMBRE : mod(y, 3) === 0 ? OMBRE : BLANC; // les mèches du visage
          return BLANC;
        };
        for (const k of pos) {
          const [x, y, z] = k.split(",").map(Number);
          vx.mettre(x, y, z, couleur(x, y, z));
        }
        plaqueFrontale(vx, { tissu: "#7A1A1A", metal: "#B9C2CC", cornes: "#B9C2CC", haut: 1 });
      },
    },
    {
      id: "couettes-princesse", nom: "Couettes de la princesse guérisseuse", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Blondes, la raie au milieu, deux longues couettes basses dans le dos et le losange violet sur le front. Ne parie jamais contre elle.",
      forme3d: (vx) => {
        const c = meches(["#C99A2E", "#F2D06B", "#FFF0B0"]);
        calotte(vx, c, 2, 1);
        frange(vx, (u) => (u === 3 || u === 4 ? 0 : u <= 1 || u >= 6 ? 2 : 1), c);
        for (const u of [0, 7]) for (let v = 1; v <= 5; v++) vx.mettre(X(u), Y(v), 4, c(X(u), Y(v), 4));
        vx.mettre(X(3), Y(1), 4, "#8E44AD");
        vx.mettre(X(4), Y(1), 4, "#8E44AD");
        for (const x of [-3, 2]) {
          vx.boite(x, 1, -7, x + 2, 3, -5, "#5A3A1A");
          cone(vx, [x + 1, 1, -6.5], [x + 1 + (x < 0 ? -0.6 : 0.6), -9, -7], 1.4, 0.7, (t, xx, y, z) => c(xx, y, z));
        }
      },
    },
  ];

  // ═══════════════════════════════ DANS LE DOS ═══════════════════════════════
  const ailes = [
    {
      id: "neuf-queues", nom: "Les neuf queues du renard", rarete: "mythique", acces: "loterie", categorie: "Mangas",
      description: "Neuf grandes queues de flammes orangées qui jaillissent du bas du dos et ondulent en éventail : la bête enfermée se réveille.",
      forme3d: (vx) => {
        // chaque queue en trois tronçons qui s'affinent et se recourbent vers le haut, chacune à sa
        // profondeur : on les distingue toutes, comme un éventail de flammes
        for (let i = 0; i < 9; i++) {
          const th = ((-84 + i * 21) * Math.PI) / 180;
          const [sx, cy] = [Math.sin(th), Math.cos(th)];
          const z = -4 - (i % 3) * 1.6;
          const p0 = [sx * 0.8, 1.5, -3];
          const p1 = [sx * 4.2, 2.5 + cy * 1.5, z - 1];
          const p2 = [sx * 8, 5 + cy * 4, z - 2];
          const p3 = [sx * 9 - sx * 1.5, 9 + cy * 5.5, z - 1.5];
          const col = (t) => (t > 0.86 ? "#FFE8A8" : t > 0.62 ? "#FFA640" : t > 0.2 ? "#F07A1E" : "#C24A0A");
          tube(vx, p0, p1, 1.1, 1.1, (t) => col(t * 0.33));
          tube(vx, p1, p2, 1, 1, (t) => col(0.33 + t * 0.33));
          tube(vx, p2, p3, 0.8, 0.8, (t) => col(0.66 + t * 0.34));
        }
      },
    },    {
      id: "epee-requin", nom: "Épée-requin enveloppée", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Une énorme lame couverte d'écailles, toujours emmaillotée de bandages, en travers du dos. On dit qu'elle dévore la force de ses ennemis.",
      forme3d: (vx) => {
        tube(vx, [-5, -2, -4], [5, 14, -4], 2.2, 1, (t, x, y) => {
          if (t < 0.17) return mod(y, 2) ? "#3A2A20" : "#6A4A2A";
          if (t > 0.95) return "#2E4E8A";
          return mod(x + y * 2, 5) === 0 ? "#2E4E8A" : mod(x + y, 3) === 0 ? "#CFC8B4" : "#E8E2D2";
        });
        tube(vx, [-6, -3, -4], [-5, -2, -4], 1, 1, () => "#8A949E");
      },
    },
    {
      id: "eventail-guerre", nom: "Éventail de guerre du clan", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Le grand éventail de guerre rond, porté de travers dans le dos pour ne pas gêner la tête : blanc cerclé de noir, son cœur rouge, et le manche de bois gainé, au cordon rouge. Il renvoie les attaques les plus terribles.",
      forme3d: (vx) => {
        sangle(vx, "#3A2A20");
        const L = 12.6, R = 4.3;
        // le manche part de la hanche droite, l'éventail s'ouvre au-dessus de l'épaule gauche
        deTravers(vx, [-4.2, -2.5], 0.685, [-9, 10, -6, 13], [-6, -5, -4], (u, v, z) => {
          const au = Math.abs(u);
          const d = Math.hypot(u, v - L);
          if (d <= R) {
            // l'éventail : deux pixels d'épaisseur, le cercle noir et la nervure en relief
            const bord = d > R - 0.75;
            const nervure = au < 0.55 && v < L + 0.5;
            const coeur = d < 1.4;
            if (z === -6) return bord || nervure || coeur ? (coeur ? "#E01B24" : "#141414") : null;
            if (z === -4) return "#2A1A0A";
            return bord ? "#141414" : coeur ? "#C4151D" : nervure ? "#141414" : v > L ? "#F6F6F2" : "#E4E4DE";
          }
          if (v < -0.2 || v > L - R + 0.5 || z === -6) return null;
          // le manche : le bout de métal, le bois gainé de cuir rouge en spirale
          if (au > 0.8) return null;
          if (v < 0.8) return "#8A949E";
          return Math.floor(v * 1.4) % 3 === 0 ? "#8A1A1A" : z === -5 ? "#6A4A2A" : "#4A3018";
        });
        // le cordon rouge et son pompon, qui pend sous le manche
        for (const [x, y] of [[-5, -2], [-5, -3], [-6, -4], [-6, -5]]) vx.mettre(x, y, -5, "#C4151D");
        vx.boite(-7, -8, -6, -5, -6, -4, "#E01B24");
      },
    },
    {
      id: "faux-trois-lames", nom: "Faux à trois lames", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Une longue hampe noire et trois lames rouges recourbées au bout : l'arme de l'immortel le plus bruyant du monde ninja.",
      forme3d: (vx) => {
        tube(vx, [5, -4, -4], [-4, 12, -4], 0.6, 0.6, () => "#2A2A2A");
        for (const [i, dy] of [[0, 0], [1, -1.8], [2, -3.6]].map(([k, d]) => [k, d])) {
          const y0 = 12 + dy;
          const x0 = -4 + -dy * 0.56;
          vx.trait(x0, y0, x0 + 4.5 - i * 0.4, y0 + 2.6, -5, -3, 0.9, (t) => (t > 0.75 ? "#E0E0E0" : "#B3121B"));
          vx.trait(x0 + 4.5 - i * 0.4, y0 + 2.6, x0 + 6 - i * 0.4, y0 + 1.4, -5, -3, 0.5, "#E0E0E0");
        }
      },
    },
    {
      id: "shuriken-geant", nom: "Shuriken géant replié", rarete: "epique", acces: "points", categorie: "Mangas",
      description: "Quatre grandes lames d'acier autour d'un anneau, qu'on déplie d'un geste avant de le lancer. Il siffle en tournant.",
      forme3d: (vx) => {
        for (let k = 0; k < 4; k++) {
          const th = ((k * 90 + 20) * Math.PI) / 180;
          const [cx, cy] = [Math.cos(th), Math.sin(th)];
          const [px, py] = [-cy, cx];
          for (let s = 1.2; s <= 7; s += 0.35) {
            const w = 2.4 * (1 - s / 8) + 0.5;
            const ox = cx * s + px * w * 0.7;
            const oy = 6 + cy * s + py * w * 0.7;
            vx.disque(ox, oy, w, -4, -2, (d) => (d > w - 0.5 ? "#8A949E" : "#D0D8E0"));
          }
        }
        vx.disque(0, 6, 1.7, -5, -2, (d) => (d < 0.7 ? null : "#3A3F4A"));
      },
    },
    {
      id: "spheres-verite", nom: "Sphères de la vérité", rarete: "mythique", acces: "loterie", categorie: "Mangas",
      description: "Sept sphères d'un noir absolu qui flottent en grand arc de cercle, loin derrière ton dos, d'une épaule à l'autre, prêtes à devenir bouclier ou bâton. Seul un sage des six voies les maîtrise.",
      forme3d: (vx) => {
        for (let i = 0; i < 7; i++) {
          const th = ((-105 + i * 35) * Math.PI) / 180;
          const c = [Math.sin(th) * 10.5, 3.4 + Math.cos(th) * 7.2, -9];
          boule(vx, c, 1.9, (t, x, y, z) => {
            const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1];
            if (dy > 0.6 && dx < -0.4 && z >= -9) return "#5A4A84"; // le reflet
            return Math.hypot(dx, dy) > 1.5 ? "#24202E" : "#111116";
          });
        }
      },
    },
    {
      id: "kunais-croises", nom: "Kunaïs croisés", rarete: "rare", acces: "points", categorie: "Mangas",
      description: "Deux kunaïs noirs croisés dans le dos, le manche entouré de tissu et l'anneau au bout. L'outil préféré de tous les ninjas.",
      forme3d: (vx) => {
        for (const sens of [-1, 1]) {
          const a = [-4.5 * sens, 1, -4];
          const b = [4.5 * sens, 12, -4];
          // l'anneau, le manche entouré de tissu, puis la lame en losange
          const pt = (t) => a.map((k, i) => k + (b[i] - k) * t);
          tube(vx, pt(0), pt(0.32), 0.55, 0.55, (t, x, y) => (mod(y, 2) ? "#E8E2D2" : "#3A2A20"));
          tube(vx, pt(0.32), pt(0.7), 1.2, 0.5, (t) => (t > 0.5 ? "#2A2D33" : "#3A3F48"));
          tube(vx, pt(0.7), pt(1), 0.7, 0.4, (t) => (t > 0.6 ? "#8A9099" : "#2A2D33"));
          boule(vx, pt(-0.06), 0.9, "#8A9099");
        }
      },
    },
    {
      id: "gourde-sable", nom: "Gourde de sable", rarete: "legendaire", acces: "loterie", categorie: "Mangas",
      description: "La grosse gourde de terre cuite pleine de sable, sanglée en travers du dos. Le sable le protège, même quand il dort.",
      forme3d: (vx) => {
        const terre = (t, x, y) => (mod(x + y, 6) === 0 ? "#B8834A" : "#A0703A");
        boule(vx, [0, 4, -6], 3.6, terre);
        boule(vx, [0, 9.5, -6], 2.6, terre);
        tube(vx, [0, 11.5, -6], [0, 13.5, -6], 1, 1, () => "#7A5028");
        vx.boite(-1, 14, -7, 1, 15, -5, "#5A3A1A");
        // la sangle en travers de la poitrine
        for (let y = 0; y < 12; y++) {
          const x = Math.round(3 - (y / 11) * 7);
          for (const z of [2, -3]) vx.mettre(x, y, z, "#6A4A2A");
        }
      },
    },
  ];

  // ═══════════════════════════════ CAPES ═══════════════════════════════
  // un nuage rouge cerné de blanc : trois ronds accolés
  const NUAGES = [[3.2, 3.5], [6.6, 8.5], [2.8, 12.6]];
  const dansNuage = (u, v) => NUAGES.some(([cx, cy]) => [[-1.1, 0.3, 1.1], [0, -0.5, 1.2], [1.1, 0.3, 1.1]].some(([dx, dy, r]) => Math.hypot(u + 0.5 - cx - dx, v + 0.5 - cy - dy) <= r));
  const capes = [
    {
      id: "manteau-nuages-rouges", nom: "Manteau aux nuages rouges", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Le long manteau noir brodé de nuages rouges cernés de blanc, la tenue de l'organisation la plus redoutée. Le col haut cache la moitié du visage.",
      face: (u, v) => {
        if (dansNuage(u, v)) return C("#C4151D");
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([du, dv]) => dansNuage(u + du, v + dv))) return C("#F2F2F2");
        if (v === 0) return C("#7A0A10");
        return (u + v) % 7 ? C("#141418") : C("#1E1E24");
      },
    },
    {
      id: "manteau-chef-village", nom: "Manteau du chef du village", rarete: "legendaire", acces: "points", categorie: "Mangas",
      description: "Le manteau blanc du chef, ses flammes rouges et orangées qui lèchent le bas : la volonté du feu se transmet de génération en génération.",
      face: (u, v) => {
        const seuil = [12, 11, 13, 10, 12, 11, 13, 10, 12, 11][u];
        if (v === seuil) return C("#F07A1E");
        if (v > seuil) return (u + v) % 3 ? C("#D0251B") : C("#B3121B");
        if (u === 0 || u === 9) return C("#E2E2E2");
        return C("#F4F4F4");
      },
    },
  ];

  // les anciennes versions remplacées par celles-ci
  const remplace = ["masque-spirale", "masque-escouade", "cagoule-copieur", "bandeau-ninja", "cheveux-copieur", "gourde-sable"];
  return { masques, chapeaux, ailes, capes, remplace };
};
