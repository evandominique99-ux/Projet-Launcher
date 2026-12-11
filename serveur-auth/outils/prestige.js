// Les cosmétiques de prestige : ils ne s'achètent pas, ne s'échangent pas et ne sortent pas à la
// loterie. Trois récompenses de saison (le podium du classement du mois, une pièce par place, de
// types différents pour les reconnaître d'un coup d'œil) et deux récompenses de parrainage.
// Repères (comme mecanique.js) : tête x -4..4, y 0..8, z -4..4 (visage vers +z), coque à 1 px ;
// corps x -4..4, y 0..12, z -2..2 (dos à z ≤ -3). Une cape : face(u, v), 10 × 16.
"use strict";

const OR = ["#FFF6C2", "#FFD54A", "#E0A21A", "#9C6A0E"];
const ARGENT = ["#FFFFFF", "#E3E9F1", "#B9C4D3", "#7D8899"];
const BRONZE = [[255, 205, 160], [214, 140, 90], [160, 92, 50], [96, 52, 26]];

module.exports = () => {
  const chapeaux = [
    {
      id: "aureole-champion", nom: "Auréole du Champion", rarete: "mythique", acces: "saison", categorie: "Saison",
      description: "Réservée au n°1 du classement du mois. Une couronne d'or à pointes serties de rubis, et au-dessus, une auréole de lumière qui flotte. Une seule par saison.",
      forme3d: (vx) => {
        // la couronne : un bandeau d'or autour de la coque, avec ses pointes et ses rubis
        for (let x = -5; x <= 4; x++)
          for (const z of [-5, 4]) {
            vx.mettre(x, 7, z, OR[2]);
            vx.mettre(x, 8, z, OR[1]);
            if ((x + 5) % 3 === 0) vx.mettre(x, 9, z, OR[0]), vx.mettre(x, 10, z, OR[1]);
          }
        for (let z = -4; z <= 3; z++)
          for (const x of [-5, 4]) {
            vx.mettre(x, 7, z, OR[2]);
            vx.mettre(x, 8, z, OR[1]);
            if ((z + 4) % 3 === 1) vx.mettre(x, 9, z, OR[0]), vx.mettre(x, 10, z, OR[1]);
          }
        for (const [x, z] of [[-1, 4], [0, 4], [-1, -5], [0, -5], [4, -1], [4, 0], [-5, -1], [-5, 0]]) vx.mettre(x, 8, z, "#E0193A");
        vx.mettre(-1, 9, 4, "#FF5C7A");
        // l'auréole : un anneau lumineux qui flotte au-dessus de la tête
        for (let x = -8; x <= 7; x++)
          for (let z = -8; z <= 7; z++) {
            const d = Math.hypot(x + 0.5, z + 0.5);
            if (d < 4.6 || d > 6.3) continue;
            vx.mettre(x, 13, z, d > 5.6 ? OR[1] : OR[0]);
          }
      },
    },
    {
      id: "couronne-lierre", nom: "Couronne de lierre du Rassembleur", rarete: "mythique", acces: "parrainage", categorie: "Parrainage",
      description: "Pour ceux qui ont fait venir 10 joueurs sur le serveur. Une couronne de lierre tressée d'un fil d'or, où fleurissent des fleurs lumineuses : une par ami amené.",
      forme3d: (vx) => {
        const feuille = (x, y, z) => ((x * 7 + y * 3 + z * 5) % 4 === 0 ? "#2E7D32" : (x + z) % 3 === 0 ? "#66BB6A" : "#43A047");
        for (let x = -5; x <= 4; x++)
          for (const z of [-5, 4]) for (let y = 6; y <= 8; y++) if ((x + y) % 2 === 0 || y === 7) vx.mettre(x, y, z, feuille(x, y, z));
        for (let z = -4; z <= 3; z++)
          for (const x of [-5, 4]) for (let y = 6; y <= 8; y++) if ((z + y) % 2 === 0 || y === 7) vx.mettre(x, y, z, feuille(x, y, z));
        // le fil d'or qui court dans le lierre
        for (let x = -5; x <= 4; x++) vx.mettre(x, 7, 5, OR[1]);
        // les fleurs : blanches, roses et dorées, en relief
        const fleurs = [[-4, 8, 5, "#FFFFFF"], [-1, 9, 5, "#FF8AC8"], [2, 8, 5, "#FFFFFF"], [5, 9, 1, "#FFD54A"], [5, 8, -3, "#FF8AC8"], [-6, 9, -1, "#FFFFFF"], [-6, 8, 2, "#FFD54A"], [1, 9, -6, "#FF8AC8"], [-3, 8, -6, "#FFFFFF"], [3, 9, -6, "#FFD54A"]];
        for (const [x, y, z, c] of fleurs) vx.mettre(x, y, z, c);
      },
    },
  ];

  const ailes = [
    {
      id: "ailes-vice-champion", nom: "Ailes d'argent du Vice-champion", rarete: "legendaire", acces: "saison", categorie: "Saison",
      description: "Réservées au n°2 du classement du mois. De grandes ailes d'argent poli déployées dans le dos, plume par plume en trois rangs, le bord d'attaque doré et les longues rémiges qui s'écartent au bout. Une broche d'or sertie d'un saphir les tient au milieu du dos. Elles brillent sous la lune.",
      forme3d: (vx) => {
        const A = ARGENT; // blanc, clair, moyen, sombre
        const BLEUTE = "#C8D4E6";
        for (const sens of [-1, 1])
          for (let k = 1; k <= 13; k++) {
            const x = sens > 0 ? k - 1 : -k;
            // le bras de l'aile : à plat près du dos (sous la tête), il monte jusqu'au poignet (k = 9 à 10),
            // puis le bord retombe vite vers la pointe
            const haut = k <= 5 ? 10 + Math.floor((k - 1) * 0.3) : k <= 10 ? Math.min(15, 11 + Math.round((k - 5) * 1.1)) : 15 - (k - 10) * 3;
            // le bas : le bout des plumes, en dents de scie ; les grandes rémiges du bout (k = 9 à 12)
            // descendent bien plus bas, en éventail
            const bas = (k <= 8 ? Math.round(6.5 - k * 0.6) : [-1, -2, -2, -1, 1][k - 9]) - (k % 2 ? 0 : 1);
            // les ailes partent un peu vers l'arrière, comme ouvertes en V
            const z0 = -4 - Math.floor(k / 4);
            for (let y = bas; y <= haut; y++) {
              const rang = haut - y;
              if (rang === 0) {
                // le bord d'attaque, doré
                vx.mettre(x, y, z0, k % 4 === 0 ? OR[0] : OR[1]);
                vx.mettre(x, y, z0 - 1, OR[2]);
              } else if (rang <= 2) {
                // les petites plumes de couverture, en écailles, posées par-dessus
                const c = (k + rang) % 2 ? A[0] : A[1];
                vx.mettre(x, y, z0, c);
                vx.mettre(x, y, z0 - 1, c);
              } else if (rang === 3 || rang === 7) {
                vx.mettre(x, y, z0, A[3]); // l'ombre sous chaque rang de plumes
              } else if (rang <= 6 && y - bas > 2) {
                // le deuxième rang : des plumes moyennes, en écailles plus grandes
                vx.mettre(x, y, z0, Math.floor((k + rang) / 2) % 2 ? A[1] : A[2]);
                vx.mettre(x, y, z0 - 1, A[1]);
              } else {
                // les grandes plumes : deux pixels de large, l'une devant l'autre, le bout blanc
                const primaire = k >= 9;
                const bout = y - bas <= 1;
                const c = bout ? A[0] : k % 2 ? (primaire ? A[0] : A[1]) : y < 5 ? BLEUTE : A[2];
                vx.mettre(x, y, z0 - (k % 2), c);
                if (k % 2 && !bout && (y + k) % 5 === 0) vx.mettre(x, y, z0 - 1, A[3]); // la tige
              }
            }
          }
        // la broche : un médaillon d'or serti d'un saphir, au milieu du dos
        vx.boite(-2, 8, -4, 2, 12, -3, (x, y) => ((x === -2 || x === 1) && (y === 8 || y === 11) ? null : OR[2]));
        vx.boite(-2, 9, -5, 2, 11, -4, OR[1]);
        vx.boite(-1, 8, -5, 1, 12, -4, OR[1]);
        vx.boite(-1, 9, -6, 1, 11, -5, (x, y) => (x === -1 && y === 10 ? "#9CC4FF" : "#2F6BE0"));
      },
    },
  ];

  const capes = [
    {
      id: "cape-podium", nom: "Cape de bronze du Podium", rarete: "epique", acces: "saison", categorie: "Saison",
      description: "Réservée au n°3 du classement du mois. Une cape de bronze brossé brodée d'une couronne de laurier et des trois marches du podium.",
      face: (u, v) => {
        const [clair, moyen, sombre, nuit] = BRONZE;
        // le laurier : deux branches en arc de part et d'autre
        const dx = u - 4.5;
        const arc = Math.abs(Math.hypot(dx, (v - 6) * 0.9) - 3.6) < 0.6 && v >= 3 && v <= 9 && Math.abs(dx) > 0.8;
        if (arc) return (u + v) % 2 ? [120, 170, 80] : [90, 140, 60];
        // l'étoile au centre
        if ((u === 4 || u === 5) && (v === 5 || v === 6)) return [255, 236, 180];
        if (((u === 3 || u === 6) && (v === 5 || v === 6)) || ((u === 4 || u === 5) && (v === 4 || v === 7))) return clair;
        // les trois marches du podium, en bas
        if (v >= 11 && v <= 14) {
          const marche = u >= 3 && u <= 6 ? 11 : u >= 1 && u <= 8 ? 12 : 13;
          if (v >= marche) return v === marche ? clair : moyen;
        }
        if (u === 0 || u === 9 || v === 0 || v === 15) return nuit;
        return (u + v * 2) % 5 === 0 ? sombre : moyen;
      },
    },
    {
      id: "cape-mentor", nom: "Cape du Mentor", rarete: "legendaire", acces: "parrainage", categorie: "Parrainage",
      description: "Pour ceux qui ont parrainé 3 joueurs. Une cape bleu nuit où deux anneaux d'or s'entrelacent sous les étoiles : le lien entre un parrain et ses filleuls.",
      face: (u, v) => {
        const anneau = (cx, cy) => Math.abs(Math.hypot(u - cx, v - cy) - 2.4) < 0.55;
        if (anneau(3.4, 7)) return v < 7 ? [255, 213, 74] : [224, 162, 26];
        if (anneau(5.6, 7)) return v >= 7 ? [255, 213, 74] : [224, 162, 26];
        if ([[1, 2], [7, 1], [8, 4], [2, 12], [7, 13], [4, 14], [1, 9]].some(([x, y]) => x === u && y === v)) return [235, 240, 255];
        if (u === 0 || u === 9) return [255, 213, 74];
        const k = v / 15;
        return [Math.round(14 + 10 * k), Math.round(30 + 20 * k), Math.round(64 + 30 * k)];
      },
    },
  ];

  return { chapeaux, masques: [], ailes, capes };
};
