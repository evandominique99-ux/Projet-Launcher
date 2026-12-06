// Cosmétiques « ingénieurs de SparnaCraft » : l'engrenage et le globe du logo, les dirigeables, les
// cartes et les machines de Create, dans le bleu du serveur. Trois chapeaux, trois masques et quatre
// objets de dos, décrits seulement en 3D (forme3d) ; leur dessin sur le skin s'en déduit.
"use strict";

const { tube, bandouliere } = require("./armes");

/** Le bleu de SparnaCraft, du plus clair au plus sombre, et le laiton des machines. */
const BLEU = ["#DCE8FF", "#A9C4FF", "#6E9BFF", "#3F6FD8", "#2C4FB8", "#1A307A", "#0F1C4A"];
const LAITON = ["#FFE08A", "#E3B341", "#9C6E1E"];
const ACIER = ["#C9CED6", "#8E9491", "#5E6361", "#3A3F45"];
const CUIR = ["#8A5A32", "#6B4226", "#4A2C18"];

/** La distance au centre de la tête dans le plan (x, z) : la tête va de -4 à 3, son centre est en 0. */
const rayonTete = (x, z) => Math.hypot(x + 0.5, z + 0.5);
/** Les bretelles d'un sac à dos, devant et sur les épaules. */
function bretelles(vx, c) {
  for (const x of [-3, 2]) {
    for (let y = 1; y <= 11; y++) vx.mettre(x, y, 2, c);
    for (let z = -2; z <= 2; z++) vx.mettre(x, 12, z, c);
  }
}
/** La coque autour de la tête : le dessus (y = 8), et les côtés de y = bas à 7. */
function calotte(vx, c, bas = 6) {
  const col = (x, y, z) => (typeof c === "function" ? c(x, y, z) : c);
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, 8, z, col(x, 8, z));
  for (let y = bas; y <= 7; y++) {
    for (let x = -5; x <= 4; x++) vx.mettre(x, y, -5, col(x, y, -5)), vx.mettre(x, y, 4, col(x, y, 4));
    for (let z = -5; z <= 4; z++) vx.mettre(-5, y, z, col(-5, y, z)), vx.mettre(4, y, z, col(4, y, z));
  }
}
/** Une coquille de boule (ou d'ovoïde : rayons rx, ry, rz), couleur selon la position. */
function ovoide(vx, [cx, cy, cz], [rx, ry, rz], c, plein = false) {
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry, (z + 0.5 - cz) / rz);
        if (d <= 1 && (plein || d > 1 - 1.5 / Math.min(rx, ry, rz))) vx.mettre(x, y, z, c(x, y, z));
      }
}
/** Une roue dentée dans un plan : pose(a, b, k) → [x, y, z] ; centre (ca, cb), rayon r sans les dents ;
 *  `trou` : le rayon du jour au milieu (0 : pleine). */
function engrenage(vx, pose, [ca, cb], r, dents, ep, [clair, moyen, sombre], trou = 0) {
  for (let a = Math.floor(ca - r - 2); a <= Math.ceil(ca + r + 2); a++)
    for (let b = Math.floor(cb - r - 2); b <= Math.ceil(cb + r + 2); b++) {
      const dx = a + 0.5 - ca, dy = b + 0.5 - cb, d = Math.hypot(dx, dy);
      const dent = Math.cos(Math.atan2(dy, dx) * dents) > 0.1;
      if (d > (dent ? r + 1.3 : r) || d < trou) continue;
      const c = d > r - 0.2 ? clair : d > r - 1.3 || d < trou + 1 ? moyen : sombre;
      for (let k = 0; k < ep; k++) vx.mettre(...pose(a, b, k), k === 0 ? c : sombre);
    }
}

module.exports = () => {
  // ─────────── chapeaux ───────────
  const chapeaux = [
    {
      id: "couronne-globe", nom: "Couronne du globe", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "L'emblème de SparnaCraft en couronne : un engrenage d'acier bleu qui ceint la tête, et le petit globe du logo qui flotte au-dessus, cerclé de son orbite de laiton.",
      forme3d: (vx) => {
        // l'anneau denté autour du crâne : la jante (y = 7 à 8) et ses dents (y = 9 et 10)
        for (let x = -6; x <= 5; x++)
          for (let z = -6; z <= 5; z++) {
            const d = rayonTete(x, z);
            if (d < 4.6 || d > 6.4) continue;
            const ang = Math.atan2(z + 0.5, x + 0.5);
            const dent = Math.cos(ang * 10) > 0.15;
            vx.mettre(x, 7, z, d > 5.6 ? BLEU[4] : BLEU[5]);
            vx.mettre(x, 8, z, d > 5.6 ? BLEU[3] : BLEU[4]);
            if (dent && d > 5) vx.mettre(x, 9, z, BLEU[2]), vx.mettre(x, 10, z, BLEU[1]);
            // les rivets blancs, un sur deux dents
            if (dent && d > 5.6 && Math.cos(ang * 5) > 0.8) vx.mettre(x, 8, z, "#FFFFFF");
          }
        // la tige, le globe (océan bleu, terres claires, méridien et équateur), son orbite
        vx.boite(-1, 9, -1, 1, 11, 1, LAITON[2]);
        ovoide(vx, [0, 13.5, 0], [2.6, 2.6, 2.6], (x, y, z) => {
          if (Math.abs(x + 0.5) < 0.6 || Math.abs(y + 0.5 - 13.5) < 0.6) return BLEU[1];
          return (x * 3 + y * 5 + z * 7) % 5 < 2 ? BLEU[0] : BLEU[3];
        }, true);
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            const d = rayonTete(x, z);
            if (d > 3.4 && d < 4.4) vx.mettre(x, Math.round(13 + (x + 0.5) * 0.25), z, LAITON[1]);
          }
      },
    },
    {
      id: "casquette-capitaine", nom: "Casquette du capitaine de dirigeable", rarete: "epique", acces: "points", categorie: "Create",
      description: "La casquette bleu nuit des capitaines du ciel : sa visière vernie, sa tresse dorée, l'insigne en engrenage, et les lunettes de vol relevées sur le dessus.",
      forme3d: (vx) => {
        // la calotte bleu nuit, un peu gonflée sur le dessus
        calotte(vx, (x, y, z) => (y === 8 && (x + z) % 4 === 0 ? BLEU[5] : BLEU[6]), 6);
        for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) if (rayonTete(x, z) < 5.3) vx.mettre(x, 9, z, z > 1 ? BLEU[5] : BLEU[6]);
        // la tresse dorée sur le front et la visière vernie qui avance
        for (let x = -5; x <= 4; x++) vx.mettre(x, 6, 4, x % 2 ? LAITON[0] : LAITON[1]);
        for (let x = -4; x <= 3; x++) for (const z of [5, 6]) vx.mettre(x, 6, z, z === 6 ? "#0A0E18" : "#141A2A");
        // l'insigne : un petit engrenage de laiton au milieu du front
        for (const [x, y] of [[-1, 7], [0, 7], [-1, 8], [0, 8]]) vx.mettre(x, y, 5, LAITON[1]);
        for (const [x, y] of [[-2, 7], [1, 7], [-1, 9], [0, 9], [-2, 8], [1, 8]]) vx.mettre(x, y, 5, LAITON[2]);
        vx.mettre(-1, 8, 6, BLEU[2]);
        // les lunettes de vol relevées sur le dessus : deux verres bleus cerclés de laiton, leur sangle
        for (const cx of [-2.5, 1.5])
          for (let x = -5; x <= 4; x++)
            for (let z = -1; z <= 4; z++) {
              const d = Math.hypot(x + 0.5 - cx, z + 0.5 - 2);
              if (d < 1.1) vx.mettre(x, 10, z, BLEU[1]);
              else if (d < 2) vx.mettre(x, 10, z, LAITON[1]);
            }
        for (const x of [-5, 4]) vx.mettre(x, 10, 2, CUIR[1]);
      },
    },
    {
      id: "haut-de-forme-diplomate", nom: "Haut-de-forme du diplomate", rarete: "epique", acces: "boutique", categorie: "Boutique",
      description: "Pour signer les traités entre factions : un haut-de-forme bleu nuit, son ruban de soie bleue et sa cocarde, épinglée d'un petit engrenage d'or.",
      forme3d: (vx) => {
        // le bord, plat et large
        for (let x = -7; x <= 6; x++) for (let z = -7; z <= 6; z++) if (rayonTete(x, z) <= 6.6) vx.mettre(x, 8, z, rayonTete(x, z) > 5.8 ? BLEU[5] : BLEU[6]);
        // le cylindre, avec un reflet sur le devant
        for (let y = 9; y <= 15; y++)
          for (let x = -5; x <= 4; x++)
            for (let z = -5; z <= 4; z++) {
              const d = rayonTete(x, z);
              if (d > 4.3) continue;
              const ruban = y === 9 || y === 10;
              if (y < 15 && d < 3.3) continue; // creux : seulement la paroi et le dessus
              vx.mettre(x, y, z, ruban ? (y === 10 ? BLEU[2] : BLEU[3]) : x === -2 && z > 1 && y > 10 ? "#2E3C6A" : BLEU[6]);
            }
        // la cocarde sur le côté gauche : blanche, bleue, blanche, et l'engrenage d'or au milieu
        for (let y = 8; y <= 12; y++)
          for (let z = -1; z <= 3; z++) {
            const d = Math.hypot(y + 0.5 - 10.5, z + 0.5 - 1.5);
            if (d > 2.4) continue;
            vx.mettre(4, y, z, d < 0.8 ? LAITON[1] : d < 1.6 ? BLEU[2] : "#F4F6FA");
          }
        vx.mettre(5, 10, 1, LAITON[0]);
      },
    },
  ];

  // ─────────── masques ───────────
  const masques = [
    {
      id: "lunettes-aeronaute", nom: "Lunettes d'aéronaute", rarete: "rare", acces: "points", categorie: "Create",
      description: "Deux grands verres ronds teintés de bleu, cerclés de laiton riveté, et leur sangle de cuir qui fait le tour de la tête. Indispensables au-dessus des nuages.",
      forme3d: (vx) => {
        // la sangle de cuir, tout autour de la tête, à la hauteur des yeux
        for (let x = -5; x <= 4; x++) vx.mettre(x, 4, -5, CUIR[1]), vx.mettre(x, 3, -5, CUIR[2]);
        for (let z = -5; z <= 3; z++) for (const x of [-5, 4]) vx.mettre(x, 4, z, CUIR[1]), vx.mettre(x, 3, z, CUIR[2]);
        // les deux verres sur les yeux (le centre des yeux de Steve : x -2,5 et 1,5 ; y 3,5)
        for (const cx of [-2.5, 1.5])
          for (let x = -5; x <= 4; x++)
            for (let y = 1; y <= 6; y++) {
              const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 3.5);
              if (d < 1.15) vx.mettre(x, y, 5, x + 0.5 < cx && y + 0.5 > 3.5 ? BLEU[0] : BLEU[2]); // le verre, et son reflet
              else if (d < 2.2) {
                vx.mettre(x, y, 5, LAITON[1]);
                vx.mettre(x, y, 6, d > 1.7 ? LAITON[2] : LAITON[0]); // la monture qui avance
              }
            }
        // le pont entre les verres
        vx.mettre(-1, 4, 5, LAITON[2]), vx.mettre(0, 4, 5, LAITON[2]);
      },
    },
    {
      id: "masque-gaz-mecanicien", nom: "Masque à gaz du mécanicien", rarete: "epique", acces: "points", categorie: "Create",
      description: "Pour les ateliers enfumés : un masque de cuir sur le bas du visage, sa grille de laiton qui avance et ses deux filtres ronds sur les joues.",
      forme3d: (vx) => {
        // le cuir sur le bas du visage, et ses sangles sur les côtés
        for (let x = -5; x <= 4; x++) for (let y = 0; y <= 2; y++) vx.mettre(x, y, 4, y === 2 ? CUIR[0] : CUIR[1]);
        for (const x of [-5, 4]) for (let z = -5; z <= 3; z++) vx.mettre(x, 2, z, CUIR[2]);
        for (let x = -5; x <= 4; x++) vx.mettre(x, 2, -5, CUIR[2]);
        // le nez de laiton qui avance, et sa grille
        for (let x = -2; x <= 1; x++)
          for (let y = 0; y <= 2; y++) {
            vx.mettre(x, y, 5, LAITON[1]);
            if (x >= -1 && x <= 0 && y <= 1) vx.mettre(x, y, 6, (x + y) % 2 ? ACIER[3] : LAITON[0]);
          }
        vx.mettre(-1, 0, 7, LAITON[2]), vx.mettre(0, 0, 7, LAITON[2]);
        // les deux filtres ronds sur les joues : un cylindre d'acier, son bouchon bleu
        for (const [x0, sens] of [[-4, -1], [3, 1]])
          for (let y = 0; y <= 2; y++)
            for (let z = 4; z <= 6; z++) {
              const bord = y === 0 || y === 2 || z === 4 || z === 6;
              vx.mettre(x0, y, z, bord ? ACIER[1] : ACIER[0]);
              vx.mettre(x0 + sens, y, z, bord ? ACIER[2] : BLEU[3]);
            }
      },
    },
    {
      id: "visiere-brume", nom: "Visière de la brume", rarete: "rare", acces: "points", categorie: "Create",
      description: "Une visière de verre bleuté qui fait le tour des yeux, comme la brume qui monte sur SparnaCraft au petit matin. Elle voit à travers.",
      forme3d: (vx) => {
        // le verre : plus clair en haut, un reflet en biais ; il fait le tour de la tête jusqu'aux tempes
        const verre = (a, y) => ((a + y) % 6 === 0 ? "#FFFFFF" : y === 4 ? BLEU[1] : y === 3 ? BLEU[2] : BLEU[3]);
        for (let x = -5; x <= 4; x++) for (let y = 2; y <= 4; y++) vx.mettre(x, y, 5, verre(x + 5, y));
        for (const x of [-5, 4]) for (let z = 1; z <= 4; z++) for (let y = 2; y <= 4; y++) vx.mettre(x, y, z, verre(z, y));
        // la monture fine, d'acier bleu sombre, en haut et en bas
        for (let x = -5; x <= 4; x++) vx.mettre(x, 5, 5, BLEU[5]), vx.mettre(x, 1, 5, BLEU[5]);
        for (const x of [-5, 4]) for (let z = -5; z <= 4; z++) vx.mettre(x, 5, z, BLEU[5]);
        for (let x = -5; x <= 4; x++) vx.mettre(x, 5, -5, BLEU[5]);
      },
    },
  ];

  // ─────────── objets de dos ───────────
  const ailes = [
    {
      id: "dirigeable-poche", nom: "Dirigeable de poche", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Un vrai petit dirigeable amarré à ton dos : son ballon bleu à côtes, ses empennages, sa nacelle de bois et son hélice. Le ciel de SparnaCraft en version miniature.",
      forme3d: (vx) => {
        bretelles(vx, CUIR[1]);
        // le harnais de cuir, collé au dos : le dirigeable y est amarré sans laisser de vide
        vx.boite(-3, 3, -3, 3, 11, -2, (x, y) => (x === -3 || x === 2 || y === 3 || y === 10 ? CUIR[2] : CUIR[0]));
        for (const x of [-3, 2]) vx.mettre(x, 7, -3, LAITON[1]);
        // les deux mâts d'amarrage, du harnais au ballon
        for (const x of [-2, 1]) vx.mettre(x, 8, -4, LAITON[2]);
        // le ballon : un long ovoïde bleu, posé contre le harnais, ses côtes claires et son ventre plus sombre
        // (centré sur le dos avec son empennage : le tout va de x -8 à 7)
        ovoide(vx, [1, 9.5, -6], [6.2, 2.9, 2.9], (x, y) => (((x % 3) + 3) % 3 === 0 ? BLEU[1] : y < 9 ? BLEU[4] : BLEU[3]));
        // les empennages, à l'arrière (côté droit du joueur)
        for (let y = 7; y <= 12; y++) vx.mettre(-6, y, -6, BLEU[5]), vx.mettre(-7, y, -6, BLEU[5]);
        for (let z = -9; z <= -3; z++) vx.mettre(-6, 9, z, BLEU[5]), vx.mettre(-7, 9, z, BLEU[5]);
        // l'hélice au bout, et la nacelle sous le ballon avec ses cordages
        for (const [y, z] of [[9, -6], [11, -6], [7, -6], [9, -8], [9, -4]]) vx.mettre(-8, y, z, y === 9 && z === -6 ? LAITON[2] : ACIER[0]);
        vx.boite(-1, 4, -8, 3, 6, -5, (x, y) => (y === 5 ? CUIR[0] : CUIR[1]));
        for (const x of [-1, 2]) vx.mettre(x, 6, -7, ACIER[1]);
        vx.mettre(0, 5, -8, BLEU[1]), vx.mettre(1, 5, -8, BLEU[1]); // les hublots éclairés
      },
    },
    {
      id: "bras-mecanique", nom: "Bras mécanique de l'ingénieur", rarete: "epique", acces: "points", categorie: "Create",
      description: "Le bras articulé de Create, monté sur un caisson d'andésite : il passe par-dessus l'épaule, sa pince de laiton prête à attraper la prochaine pièce.",
      forme3d: (vx) => {
        bretelles(vx, CUIR[2]);
        // le caisson d'andésite, cadre de laiton
        vx.boite(-3, 2, -6, 3, 9, -2, (x, y, z) => (x === -3 || x === 2 || y === 2 || y === 8 ? LAITON[1] : (x + y + z) % 3 === 0 ? ACIER[2] : ACIER[1]));
        // la base tournante sur le dessus, l'épaule, le bras et l'avant-bras
        vx.boite(1, 9, -5, 4, 10, -3, ACIER[3]);
        tube(vx, [3, 9.5, -4], [7, 14.5, -4], 0.9, 0.9, (t, x, y) => ((x + y) % 3 === 0 ? ACIER[0] : ACIER[1]));
        tube(vx, [7, 14.5, -4], [8.5, 9, -1], 0.75, 0.75, (t, x, y) => ((x + y) % 3 === 0 ? ACIER[0] : ACIER[1]));
        // les articulations de laiton, et la pince à deux doigts
        vx.boite(6, 14, -5, 8, 16, -3, LAITON[1]);
        vx.boite(8, 8, -2, 10, 10, 0, LAITON[1]);
        vx.boite(8, 6, -2, 9, 8, -1, LAITON[2]);
        vx.boite(9, 6, -1, 10, 8, 0, LAITON[2]);
      },
    },
    {
      id: "embleme-sparnacraft", nom: "Emblème de SparnaCraft", rarete: "mythique", acces: "loterie", categorie: "Create",
      description: "Le logo du serveur, en grand et en relief dans ton dos : l'engrenage bleu nuit riveté de blanc, et le globe aux terres claires qui en sort.",
      forme3d: (vx) => {
        bandouliere(vx, BLEU[6]);
        // l'engrenage, ajouré au milieu, et ses rivets blancs sur la jante
        engrenage(vx, (a, b, k) => [a, b, -3 - k], [0, 5], 5.4, 14, 2, [BLEU[1], BLEU[3], BLEU[5]], 3.6);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          vx.mettre(Math.round(Math.cos(a) * 4.5 - 0.5), Math.round(5 + Math.sin(a) * 4.5 - 0.5), -3, "#FFFFFF");
        }
        // le globe : une demi-boule qui sort du dos, océan bleu, terres claires, méridien et équateur
        ovoide(vx, [0, 5, -4], [3.6, 3.6, 3.2], (x, y, z) => {
          if (z > -4) return null;
          if (Math.abs(y + 0.5 - 5) < 0.55 || Math.abs(x + 0.5) < 0.55) return BLEU[1];
          const terre = Math.sin(x * 1.3 + y * 0.9) + Math.cos(y * 1.1 - z * 0.8) > 0.8;
          return terre ? BLEU[0] : BLEU[3];
        }, true);
      },
    },
    {
      id: "sacoche-cartographe", nom: "Sacoche du cartographe", rarete: "rare", acces: "points", categorie: "Create",
      description: "Une sacoche de cuir patiné, deux cartes roulées qui dépassent, nouées de bleu, et une boussole de laiton sur le rabat. Pour tracer les routes entre les villes.",
      forme3d: (vx) => {
        bandouliere(vx, CUIR[2]);
        // la sacoche et son rabat
        vx.boite(-4, 1, -6, 4, 9, -2, (x, y) => (y === 1 ? CUIR[2] : (x + y) % 4 === 0 ? CUIR[2] : CUIR[1]));
        vx.boite(-4, 5, -7, 4, 9, -6, (x, y) => (y === 5 ? CUIR[1] : CUIR[0]));
        // la boussole sur le rabat : sa monture de laiton, son cadran blanc, l'aiguille bleue
        for (let x = -2; x <= 1; x++)
          for (let y = 5; y <= 8; y++) {
            const d = Math.hypot(x + 0.5, y + 0.5 - 6.5);
            if (d > 1.9) continue;
            vx.mettre(x, y, -7, d > 1.2 ? LAITON[1] : (x === -1 && y >= 6) || (x === 0 && y === 7) ? BLEU[3] : "#F4F1E8");
          }
        // les deux cartes roulées, et leur ruban bleu
        for (const [x, h] of [[-2, 11], [1, 10]])
          for (let y = 7; y <= h; y++) for (const z of [-4, -3]) vx.mettre(x, y, z, y === 9 ? BLEU[3] : y === h ? "#D9CBA6" : "#EFE6CF");
      },
    },
  ];

  return { chapeaux, masques, ailes, capes: [] };
};
