// Les cosmétiques secrets : ils se gagnent en trouvant les easter eggs cachés sur le site (voir
// SECRETS dans progression.js). Ils ne s'achètent pas, ne s'échangent pas, ne sortent pas à la loterie.
// Repères (comme prestige.js) : tête x -4..4, y 0..8, z -4..4 (visage vers +z), coque à 1 px ;
// corps x -4..4, y 0..12, z -2..2 (dos à z ≤ -3). Une cape : face(u, v), 10 × 16.
"use strict";

const NOIR = ["#0E0E12", "#1E1E26", "#34343F"];

module.exports = () => {
  const chapeaux = [
    {
      id: "helice-chasseur", nom: "Casquette à hélice du Chasseur d'œufs", rarete: "mythique", acces: "secret", categorie: "Secrets",
      description: "Pour qui a trouvé tous les secrets du site. Une casquette en quartiers rouge, jaune, bleu et vert, avec sa visière et une hélice qui attend le moindre courant d'air.",
      forme3d: (vx) => {
        const quartier = (x, z) => (x < 0 ? (z < 0 ? "#E53935" : "#FDD835") : z < 0 ? "#1E88E5" : "#43A047");
        const sombre = { "#E53935": "#B71C1C", "#FDD835": "#F9A825", "#1E88E5": "#1565C0", "#43A047": "#2E7D32" };
        // le dôme : une couche sur la tête, puis une plus petite au-dessus
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            const c = quartier(x, z);
            vx.mettre(x, 8, z, (x + z) % 4 === 0 ? sombre[c] : c);
            if (x === -5 || x === 4 || z === -5 || z === 4) vx.mettre(x, 7, z, sombre[c]);
          }
        for (let x = -3; x <= 2; x++) for (let z = -3; z <= 2; z++) vx.mettre(x, 9, z, quartier(x, z));
        // la visière, devant
        for (let x = -4; x <= 3; x++) for (let z = 5; z <= 6; z++) vx.mettre(x, 7, z, z === 6 ? "#B71C1C" : "#E53935");
        // le bouton sur le dôme, la tige, et l'hélice : deux pales qui s'élargissent puis s'affinent,
        // légèrement vrillées (le bord d'attaque plus haut), autour d'un moyeu doré
        vx.boite(-1, 10, -1, 1, 11, 1, "#FFD54A");
        vx.boite(-1, 11, -1, 0, 13, 0, "#B0B0B0");
        vx.boite(-1, 13, -1, 1, 14, 1, "#FFD54A");
        vx.mettre(-1, 14, -1, "#FFF3B0");
        for (const s of [-1, 1]) {
          for (let i = 1; i <= 6; i++) {
            const x = s < 0 ? -1 - i : i;
            const large = i <= 1 || i >= 6 ? 1 : 2;
            const c = i >= 5 ? (s < 0 ? "#FF8A80" : "#90CAF9") : s < 0 ? "#E53935" : "#1E88E5";
            const fonce = s < 0 ? "#B71C1C" : "#1565C0";
            // la pale : d'un côté elle monte d'un cran au bout (le vrillage), de l'autre elle descend
            const y = 13 + (i >= 4 ? (s < 0 ? 1 : 0) : 0);
            vx.mettre(x, y, -1, c);
            if (large === 2) vx.mettre(x, y, s < 0 ? 0 : -2, i === 3 ? fonce : c);
          }
        }
      },
    },
  ];

  const masques = [
    {
      id: "lunettes-8bit", nom: "Lunettes 8-bit du Tricheur", rarete: "epique", acces: "secret", categorie: "Secrets",
      description: "Pour qui connaît le code de triche des anciens. Des lunettes noires en gros pixels, avec leurs reflets blancs : la classe absolue, sans effort.",
      forme3d: (vx) => {
        // la monture : une barre pleine sur toute la largeur, posée devant les yeux
        for (let x = -5; x <= 4; x++) vx.mettre(x, 4, 5, NOIR[0]);
        // les verres, avec leurs reflets en haut à gauche
        for (const x0 of [-4, 0]) {
          for (let x = x0; x <= x0 + 3; x++) vx.mettre(x, 3, 5, x === x0 + 1 ? "#FFFFFF" : NOIR[1]);
          vx.mettre(x0, 2, 5, NOIR[1]);
          vx.mettre(x0 + 1, 2, 5, NOIR[2]);
          vx.mettre(x0 + 2, 2, 5, NOIR[1]);
          vx.mettre(x0 + 2, 3, 5, "#DDE3EE");
        }
        // les branches, jusqu'aux oreilles
        for (const x of [-5, 4]) for (let z = 0; z <= 4; z++) vx.mettre(x, 4, z, NOIR[0]);
      },
    },
  ];

  const ailes = [
    {
      id: "petite-lune", nom: "Petite lune de poche", rarete: "rare", acces: "secret", categorie: "Secrets",
      description: "Pour qui a insisté jusqu'à décrocher la lune du site. Un croissant de lune qui flotte dans ton dos, avec deux petites étoiles qui lui tiennent compagnie.",
      forme3d: (vx) => {
        // le croissant : un disque moins un disque décalé
        for (let x = -6; x <= 5; x++)
          for (let y = 0; y <= 12; y++) {
            const d = Math.hypot(x + 0.5, y - 6);
            const creux = Math.hypot(x - 2.2, y - 7.2);
            if (d > 5.6 || creux < 4.6) continue;
            const bord = d > 4.7 || creux < 5.4;
            const c = (x * 3 + y) % 7 === 0 ? "#D9BC5A" : bord ? "#F2D774" : "#FFF3B0";
            vx.mettre(x, y, -5, c);
            if (!bord) vx.mettre(x, y, -6, "#E8CF6A");
          }
        // les deux étoiles
        for (const [x, y] of [[5, 9], [6, 2]]) {
          vx.mettre(x, y, -5, "#FFFFFF");
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) vx.mettre(x + dx, y + dy, -5, "#CFE3FF");
        }
      },
    },
  ];

  const capes = [
    {
      id: "cape-etoile-filante", nom: "Cape de l'Étoile filante", rarete: "legendaire", acces: "secret", categorie: "Secrets",
      description: "Pour qui a attrapé l'étoile filante qui traverse parfois le ciel du site. Une nuit violette où file une étoile d'or, sa traînée rose et bleue derrière elle.",
      face: (u, v) => {
        // l'étoile, en haut à droite, et sa traînée qui descend vers la gauche
        const sx = 7, sy = 3;
        if (u === sx && v === sy) return [255, 255, 255];
        if ((Math.abs(u - sx) + Math.abs(v - sy)) === 1) return [255, 224, 120];
        const t = (sx - u + (v - sy)) / 2; // distance le long de la traînée
        const ecart = Math.abs((sx - u) - (v - sy)); // écart à la diagonale
        if (t > 0.5 && t < 8 && ecart <= (t < 3 ? 1 : 0)) {
          const k = t / 8;
          return [Math.round(255 - 120 * k), Math.round(200 - 90 * k), Math.round(160 + 80 * k)];
        }
        // quelques étoiles fixes
        if ([[1, 1], [4, 6], [8, 9], [2, 11], [6, 13], [9, 5], [3, 15], [0, 7]].some(([x, y]) => x === u && y === v)) return [230, 236, 255];
        if (u === 0 || u === 9 || v === 0 || v === 15) return [255, 200, 90];
        // la nuit : du violet profond en haut au bleu nuit en bas
        const k = v / 15;
        const bruit = (u * 7 + v * 13) % 5 === 0 ? 8 : 0;
        return [Math.round(52 - 30 * k + bruit), Math.round(22 + 8 * k + bruit), Math.round(86 - 10 * k + bruit)];
      },
    },
  ];

  return { chapeaux, masques, ailes, capes };
};
