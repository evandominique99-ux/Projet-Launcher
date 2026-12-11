// Génère les cosmétiques du serveur et leur catalogue (cosmetiques/catalogue.json) :
//   capes    cosmetiques/capes/<id>.png     texture de cape 64 × 32 (et ses élytres)
//   chapeaux cosmetiques/chapeaux/<id>.png  texture de skin 64 × 64 où seul le calque de la tête
//                                            (le « chapeau » du skin) est dessiné : le serveur le
//                                            pose sur le skin du joueur, il se voit en jeu sans mod
//   masques  cosmetiques/masques/<id>.png   comme un chapeau, posé par-dessus (sauf sous un casque
//                                            qui couvre le visage : « visage » au catalogue)
//   ailes    cosmetiques/ailes/<id>.png     « Sacs à dos » à l'écran : tout ce qui se porte dans le
//                                            dos (sacs, armes, boucliers, ailes repliées), en texture
//                                            de skin 64 × 64 où seul le calque du corps est dessiné ;
//                                            posé sur le skin comme un chapeau, visible sans mod.
//            cosmetiques/ailes/<id>.elytres.png  pour les vraies ailes : texture d'élytres 64 × 32
//                                            (texture ELYTRA du profil, quand le joueur en porte)
//
// Raretés : commun · rare · epique · legendaire · mythique. Accès : « libre » (tout le monde),
// « points » (boutique, prix en points de vote), « vote » (paliers de vote du mois), « donateur »,
// « equipe », « unique » (un seul joueur au monde, donné par l'admin), « loterie » (seulement à la
// loterie de la boutique).
//
// Lancer : node outils/generer-cosmetiques.js   (aucune dépendance)

"use strict";

const fs = require("fs");
const path = require("path");
const { encoder } = require("../png");

// où écrire : DOSSIER_COSMETIQUES (comme le serveur), sinon serveur-auth/cosmetiques
const SORTIE = process.env.DOSSIER_COSMETIQUES || path.join(__dirname, "..", "cosmetiques");
// Prix en jetons (les points de vote) : un joueur actif en gagne ~120 par mois en votant, plus les
// paliers. Un rare se paie en quelques jours, un épique en deux semaines, un légendaire en un mois.
const PRIX = { commun: 0, rare: 25, epique: 60, legendaire: 150, mythique: 400 };

// ───────────────────────── Couleurs ─────────────────────────

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const borne = (t) => Math.min(1, Math.max(0, t));
const mel = (a, b, t) => {
  const A = typeof a === "string" ? hex(a) : a;
  const B = typeof b === "string" ? hex(b) : b;
  return A.map((c, i) => Math.round(c + (B[i] - c) * borne(t)));
};
const sombre = (c, f) => (typeof c === "string" ? hex(c) : c).map((x) => Math.min(255, Math.round(x * f)));
/** Dégradé à plusieurs arrêts : [[0, "#…"], [0.5, "#…"], [1, "#…"]] */
function degrade(arrets, t) {
  t = borne(t);
  for (let i = 1; i < arrets.length; i++) {
    if (t <= arrets[i][0]) {
      const [t0, c0] = arrets[i - 1];
      const [t1, c1] = arrets[i];
      return mel(c0, c1, (t - t0) / (t1 - t0 || 1));
    }
  }
  return hex(arrets[arrets.length - 1][1]);
}
/** Bruit déterministe (même texture à chaque génération). */
const bruit = (x, y, g) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + g * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Petit motif en pixels : lignes de texte, « # » = dedans. */
function motif(lignes, x0, y0) {
  const points = new Set();
  lignes.forEach((l, y) => [...l].forEach((c, x) => c === "#" && points.add(`${x + x0},${y + y0}`)));
  return (u, v) => points.has(`${u},${v}`);
}
const C = hex;

// ───────────────────────── Capes ─────────────────────────
// face(u, v) : la face vue de dos (u de 0 à 9, v de 0 à 15) ; doublure, tranches et élytres en découlent.

const CAPES = [
  // ── le gros lot de la loterie : une toile vierge que le joueur dessine pixel par pixel sur le
  //    site (serveur.js : « surMesure », routes /api/cape-sur-mesure) ──
  {
    id: "toile-createur", nom: "Toile du créateur", rarete: "mythique", acces: "loterie", categorie: "Sur mesure", surMesure: true, jackpot: true,
    description: "La cape la plus rare du serveur : une toile vierge que tu dessines toi-même, pixel par pixel, sur le site. Personne n'aura jamais la même.",
    face: (u, v) => {
      const toile = (u + v) % 2 ? [244, 238, 226] : [236, 229, 214];
      // une éclaboussure de peinture en arc-en-ciel, en diagonale
      const d = v - (u * 0.9 + 3);
      const ARC = ["#E53935", "#FB8C00", "#FDD835", "#43A047", "#1E88E5", "#8E24AA"];
      if (d >= 0 && d < 6) return C(ARC[Math.floor(d)]);
      // le pinceau, en bas
      if (v >= 12 && u === 7) return C(v === 12 ? "#3A3F45" : "#8A5A2B");
      if (v === 11 && u >= 6 && u <= 8) return C("#E3B341");
      return toile;
    },
  },
  // ── celles de la première saison (toujours libres) ──
  {
    id: "aurore", nom: "Aurore", rarete: "rare", acces: "libre", categorie: "Ciel",
    description: "Les lumières du Grand Nord qui dansent dans ton dos.",
    face: (u, v) => {
      const fond = degrade([[0, "#0B1033"], [0.6, "#10224A"], [1, "#07141F"]], v / 15);
      const d = Math.abs(v - (Math.sin(u * 0.9 + v * 0.55) * 1.6 + 6));
      if (d < 1.2) return mel(fond, "#5CFFB0", 1 - d / 1.4);
      const d2 = Math.abs(v - (Math.sin(u * 0.7 - v * 0.4 + 2) * 1.4 + 10));
      if (d2 < 1) return mel(fond, "#B47CFF", 1 - d2 / 1.2);
      if (bruit(u, v, 3) > 0.94) return C("#E8F4FF");
      return fond;
    },
  },
  {
    id: "synthwave", nom: "Synthwave", rarete: "rare", acces: "libre", categorie: "Rétro",
    description: "Soleil couchant rétro des années 80, grille néon comprise.",
    face: (u, v) => {
      if (v < 9) {
        const dx = u - 4.5;
        const dy = v - 8.5;
        if (dx * dx + dy * dy < 30 && v !== 7) return degrade([[0, "#FFE45C"], [1, "#FF2E88"]], (v - 4) / 4);
        return degrade([[0, "#12002A"], [1, "#5A1170"]], v / 8);
      }
      if (v === 9) return C("#FF2E88");
      if (v === 11 || v === 14) return C("#C724FF");
      for (let k = -3; k <= 3; k++) if (Math.abs(u - (4.5 + k * (v - 8) * 0.55)) < 0.5) return C("#00E5FF");
      return C("#14002E");
    },
  },
  {
    id: "sakura", nom: "Sakura", rarete: "commun", acces: "libre", categorie: "Nature",
    description: "Pétales de cerisier au printemps, tout en douceur.",
    face: (u, v) => {
      const fond = degrade([[0, "#FFE3EE"], [1, "#F7A6C4"]], v / 15);
      const branche = motif(["#.........", ".##.......", "...##.....", ".....#....", "......##..", "........##"], 0, 0);
      if (branche(u, v)) return C("#5A3A3A");
      const fleur = bruit(u, v, 9);
      if (fleur > 0.9) return C("#FFFFFF");
      if (fleur > 0.8) return C("#FF6FA3");
      return fond;
    },
  },
  {
    id: "galaxie", nom: "Galaxie", rarete: "rare", acces: "libre", categorie: "Ciel",
    description: "Une nébuleuse entière, rien que pour toi.",
    face: (u, v) => {
      const n = bruit(Math.floor(u / 2), Math.floor(v / 2), 4) * 0.5 + bruit(u, v, 5) * 0.5;
      const fond = degrade([[0, "#05031A"], [0.5, "#2A0B57"], [0.75, "#7A1E9C"], [1, "#E0569B"]], n * 0.9 + Math.sin(u + v * 0.4) * 0.1);
      const etoile = bruit(u, v, 11);
      if (etoile > 0.95) return C("#FFFFFF");
      if (etoile > 0.91) return C("#9FD8FF");
      return fond;
    },
  },
  {
    id: "braise", nom: "Braise", rarete: "rare", acces: "libre", categorie: "Éléments",
    description: "De la roche volcanique, et la lave qui coule dans ses fissures.",
    face: (u, v) => {
      const roche = mel("#1A1414", "#2E2422", bruit(u, v, 6));
      const fissure = Math.abs(Math.sin(u * 1.3 + Math.sin(v * 0.8) * 2.2 + v * 0.35));
      if (fissure < 0.18) return C("#FFD23F");
      if (fissure < 0.42) return degrade([[0, "#FF8A1F"], [1, "#B3200E"]], (fissure - 0.18) / 0.24);
      return roche;
    },
  },
  {
    id: "givre", nom: "Givre", rarete: "commun", acces: "libre", categorie: "Éléments",
    description: "Un cristal de glace parfait, taillé dans l'hiver.",
    face: (u, v) => {
      const fond = degrade([[0, "#F3FBFF"], [1, "#8CC8F0"]], v / 15);
      const flocon = motif(["....#.....", "..#.#.#...", "...###....", "#.#####.#.", "...###....", "..#.#.#...", "....#....."], 0, 4);
      if (flocon(u, v)) return C("#FFFFFF");
      if (bruit(u, v, 2) > 0.9) return C("#D4EEFF");
      return fond;
    },
  },
  {
    id: "matrice", nom: "Matrice", rarete: "rare", acces: "libre", categorie: "Tech",
    description: "Du code vert qui défile. Tu vois la réalité telle qu'elle est.",
    face: (u, v) => {
      const debut = Math.floor(bruit(u, 0, 7) * 16);
      const longueur = 3 + Math.floor(bruit(u, 1, 7) * 6);
      const d = (v - debut + 16) % 16;
      if (d === 0) return C("#D8FFD8");
      if (d < longueur) return mel("#00FF66", "#003311", d / longueur);
      return bruit(u, v, 8) > 0.92 ? C("#0B3D1E") : C("#020A04");
    },
  },
  {
    id: "vaporwave", nom: "Vaporwave", rarete: "commun", acces: "libre", categorie: "Rétro",
    description: "Rayures pastel en diagonale, ambiance plage virtuelle.",
    face: (u, v) => C(["#FF9ED8", "#8EF6FF", "#C9A7FF"][Math.floor((u + v) / 3) % 3]),
  },
  {
    id: "prisme", nom: "Prisme", rarete: "commun", acces: "libre", categorie: "Tech",
    description: "Toutes les couleurs à la fois, en dégradé.",
    face: (u, v) => degrade([[0, "#FF3B3B"], [0.2, "#FFB03B"], [0.4, "#F6FF3B"], [0.6, "#3BFF7A"], [0.8, "#3BB6FF"], [1, "#B43BFF"]], ((u * 0.6 + v) / 21) % 1),
  },
  {
    id: "abysse", nom: "Abysse", rarete: "rare", acces: "libre", categorie: "Nature",
    description: "Le fond de l'océan, ses bulles et ses créatures qui brillent.",
    face: (u, v) => {
      const fond = degrade([[0, "#0E6E8C"], [0.5, "#06345A"], [1, "#020D24"]], v / 15);
      const meduse = motif([".###.", "#####", "#.#.#", ".#.#.", "#...#"], 3, 8);
      if (meduse(u, v)) return v < 10 ? C("#FF7BF2") : C("#C04BD8");
      if (bruit(u, v, 12) > 0.93 && v < 8) return C("#BFF3FF");
      return fond;
    },
  },

  // ── sobres : pour aller avec n'importe quel skin ──
  {
    id: "nuit", nom: "Nuit", rarete: "commun", acces: "libre", categorie: "Sobre",
    description: "Noir profond, un simple liseré. L'élégance sans effort.",
    face: (u, v) => (u === 0 || u === 9 || v === 15 ? C("#3A3F52") : mel("#15171F", "#1C1F29", bruit(u, v, 21) * 0.6)),
  },
  {
    id: "ardoise", nom: "Ardoise", rarete: "commun", acces: "libre", categorie: "Sobre",
    description: "Un gris pierre, discret et solide.",
    face: (u, v) => mel(degrade([[0, "#5A6472"], [1, "#2E343F"]], v / 15), "#262B33", bruit(u, v, 22) > 0.85 ? 0.4 : 0),
  },
  {
    id: "craie", nom: "Craie", rarete: "commun", acces: "libre", categorie: "Sobre",
    description: "Blanc cassé et bordure grège : tout en douceur.",
    face: (u, v) => (u === 0 || u === 9 || v === 0 || v === 15 ? C("#B9B2A3") : mel("#EDE8DD", "#E2DCCD", bruit(u, v, 23))),
  },
  {
    id: "marine", nom: "Marine", rarete: "commun", acces: "libre", categorie: "Sobre",
    description: "Bleu marine et deux rayures blanches, comme un pull de marin.",
    face: (u, v) => (v === 3 || v === 5 ? C("#E8EEF7") : v === 4 ? C("#C8102E") : C("#1B2A4A")),
  },
  {
    id: "bordeaux", nom: "Bordeaux", rarete: "commun", acces: "libre", categorie: "Sobre",
    description: "Velours bordeaux et fil d'or sur les bords.",
    face: (u, v) => (u === 0 || u === 9 ? C("#C9A24B") : degrade([[0, "#6E1A2C"], [1, "#3A0B16"]], v / 15)),
  },
  {
    id: "sapin", nom: "Sapin", rarete: "commun", acces: "libre", categorie: "Sobre",
    description: "Vert forêt, deux fines lignes dorées. Classique.",
    face: (u, v) => (v === 1 || v === 14 ? C("#C9A24B") : mel("#1F3B2C", "#18301F", v / 15)),
  },
  {
    id: "sable", nom: "Sable", rarete: "commun", acces: "libre", categorie: "Sobre",
    description: "La couleur des dunes, un peu plus sombre vers le bas.",
    face: (u, v) => mel(degrade([[0, "#E2CFA4"], [1, "#B89E6E"]], v / 15), "#A88B58", bruit(u, v, 24) > 0.88 ? 0.5 : 0),
  },

  // ── motifs ──
  {
    id: "damier", nom: "Damier", rarete: "rare", acces: "points", categorie: "Motifs",
    description: "Le drapeau à damier de la ligne d'arrivée.",
    face: (u, v) => (((u >> 1) + (v >> 1)) % 2 ? C("#111318") : C("#EEF0F2")),
  },
  {
    id: "tartan", nom: "Tartan", rarete: "rare", acces: "points", categorie: "Motifs",
    description: "Un tissu écossais rouge et vert, chaud et chic.",
    face: (u, v) => {
      const bu = u % 5 === 2;
      const bv = v % 5 === 2;
      if (bu && bv) return C("#0D1F16");
      if (bu || bv) return C("#1D3B2A");
      if (u % 5 === 4 && v % 2 === 0) return C("#E3C35A");
      return C("#8B1E2D");
    },
  },
  {
    id: "camouflage", nom: "Camouflage", rarete: "rare", acces: "points", categorie: "Motifs",
    description: "Pour se fondre dans la forêt. Ou pas.",
    face: (u, v) => {
      const n = bruit(Math.floor(u / 2), Math.floor(v / 2), 31) * 0.7 + bruit(u, v, 32) * 0.3;
      return C(n < 0.3 ? "#3B2F1E" : n < 0.55 ? "#4B5320" : n < 0.8 ? "#6B7A3A" : "#8A8B5C");
    },
  },
  {
    id: "couchant", nom: "Coucher de soleil", rarete: "rare", acces: "points", categorie: "Ciel",
    description: "Le soleil qui plonge dans la mer, ciel orange et violet.",
    face: (u, v) => {
      const dx = u - 4.5;
      const dy = v - 10;
      if (v < 11 && dx * dx + dy * dy < 9) return mel("#FFE29A", "#FFB347", (dx * dx + dy * dy) / 9);
      if (v >= 11) return Math.sin(u * 1.4 + v * 2) > 0.6 ? C("#FF9A6B") : degrade([[0, "#3A2C70"], [1, "#1B1440"]], (v - 11) / 4);
      return degrade([[0, "#6A2C70"], [0.5, "#FF5E62"], [1, "#FFB347"]], v / 10);
    },
  },
  {
    id: "ocean", nom: "Océan", rarete: "rare", acces: "points", categorie: "Nature",
    description: "Des vagues bleues et leur écume blanche.",
    face: (u, v) => (Math.sin(u * 1.2 + v * 0.9) > 0.86 ? C("#E6FBFF") : degrade([[0, "#63C5DA"], [1, "#0B4F6C"]], v / 15)),
  },
  {
    id: "tournesol", nom: "Tournesol", rarete: "rare", acces: "points", categorie: "Nature",
    description: "Une grande fleur jaune qui suit le soleil.",
    face: (u, v) => {
      const dx = u - 4.5;
      const dy = v - 6;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1.8) return bruit(u, v, 33) > 0.6 ? C("#3B2410") : C("#5B3A1A");
      if (d < 3.8) return Math.cos(Math.atan2(dy, dx) * 6) > -0.3 ? C("#FFC93C") : C("#F2A900");
      if (v > 9 && Math.abs(u - 4.5) < 0.6) return C("#3E8E41");
      if (v === 12 && (u === 3 || u === 6)) return C("#5CB85C");
      return degrade([[0, "#9ED8F0"], [1, "#6BB7DB"]], v / 15);
    },
  },

  // ── épiques ──
  {
    id: "engrenages", nom: "Engrenages", rarete: "epique", acces: "points", categorie: "Create",
    description: "Une plaque de laiton et sa roue dentée, comme les machines de Create.",
    face: (u, v) => {
      const dx = u - 4.5;
      const dy = v - 7.5;
      const d = Math.sqrt(dx * dx + dy * dy);
      const a = Math.atan2(dy, dx);
      const rayon = 3.3 + (Math.cos(a * 8) > 0.2 ? 0.9 : 0);
      if (d < 1) return C("#3A2810");
      if (d < 1.6) return C("#8C6A2C");
      if (d < rayon) return d > rayon - 0.8 ? C("#C99A3A") : C("#E3C16F");
      if ((u === 1 || u === 8) && (v === 1 || v === 14)) return C("#F5DFA0");
      return v % 5 === 0 ? C("#5A3F1A") : C("#6E4E22");
    },
  },
  {
    id: "dirigeable", nom: "Dirigeable", rarete: "epique", acces: "points", categorie: "Aeronautics",
    description: "Un ballon rouge qui file entre les nuages : le ciel est à toi.",
    face: (u, v) => {
      const dx = (u - 4.5) / 4;
      const dy = (v - 5) / 3;
      if (dx * dx + dy * dy < 1) return v === 5 ? C("#F2C14E") : (u + v) % 4 === 0 ? C("#A93226") : C("#C0392B");
      if (v === 9 && u >= 3 && u <= 6) return C("#6D4C2F");
      if (v === 8 && (u === 3 || u === 6)) return C("#4A3220");
      if (bruit(Math.floor(u / 2), Math.floor(v / 2), 34) > 0.72 && v > 9) return C("#FFFFFF");
      return degrade([[0, "#9FD3FF"], [1, "#E9F6FF"]], v / 15);
    },
  },
  {
    id: "neon", nom: "Néon cyber", rarete: "epique", acces: "points", categorie: "Tech",
    description: "Une ville la nuit, des lignes de néon cyan et rose.",
    face: (u, v) => {
      if (u % 3 === 0) return bruit(u, v, 35) > 0.5 ? C("#00F0FF") : C("#00788A");
      if (v % 4 === 0) return C("#FF00C8");
      return bruit(u, v, 36) > 0.93 ? C("#FFF36B") : C("#0A0A1A");
    },
  },
  {
    id: "ecailles", nom: "Écailles de dragon", rarete: "epique", acces: "points", categorie: "Légendes",
    description: "Des écailles vertes, dures comme l'acier, qui brillent au soleil.",
    face: (u, v) => {
      const decal = Math.floor(v / 2) % 2;
      const haut = v % 2 === 0 && (u + decal) % 2 === 0;
      if (haut) return C("#6EE7A8");
      return degrade([[0, "#1B8A5A"], [1, "#0F3D27"]], v / 15 + ((u + decal) % 2) * 0.1);
    },
  },
  {
    id: "lune", nom: "Lune et étoiles", rarete: "epique", acces: "points", categorie: "Ciel",
    description: "Un croissant de lune sur un ciel d'encre.",
    face: (u, v) => {
      const d1 = (u - 4) ** 2 + (v - 5) ** 2;
      const d2 = (u - 5.4) ** 2 + (v - 4.2) ** 2;
      if (d1 < 7 && d2 > 5) return C("#F4F1C9");
      if (bruit(u, v, 37) > 0.93) return C("#FFFFFF");
      if (bruit(u, v, 38) > 0.95) return C("#FFE9A0");
      return degrade([[0, "#0B1A3A"], [1, "#050A1A"]], v / 15);
    },
  },

  // ── légendaires ──
  {
    id: "nether", nom: "Nether", rarete: "legendaire", acces: "vote", categorie: "Dimensions",
    description: "La roche du Nether et ses rivières de lave. Palier de vote du mois.",
    face: (u, v) => {
      const lave = Math.abs(Math.sin(u * 0.9 + v * 0.45 + Math.sin(v * 0.7)));
      if (lave < 0.14) return C("#FFE066");
      if (lave < 0.3) return C("#FF7B1C");
      const n = bruit(u, v, 39);
      return n > 0.8 ? C("#8F2A2A") : n > 0.4 ? C("#6B1A1A") : C("#4E1111");
    },
  },
  {
    id: "ender", nom: "Ender", rarete: "legendaire", acces: "points", categorie: "Dimensions",
    description: "Le vide de l'End, ses étoiles et l'œil qui te regarde.",
    face: (u, v) => {
      const oeil = (u - 4.5) ** 2 + (v - 7.5) ** 2;
      if (oeil < 1.2) return C("#0B3D2E");
      if (oeil < 4.5) return C("#3FD88F");
      if (oeil < 6) return C("#1E8F5E");
      const n = bruit(u, v, 40);
      if (n > 0.92) return C("#2EE6C5");
      if (n > 0.86) return C("#8F5BFF");
      return C("#0A0612");
    },
  },

  // ── exclusives : les donateurs, l'équipe et les pièces uniques ──
  {
    id: "fondateur", nom: "Étoile royale", rarete: "legendaire", acces: "donateur", categorie: "Soutien",
    description: "La cape des grades Aéronaute et Commandant : un velours bleu roi bordé d'or, l'étoile d'or dans sa couronne de laurier nouée d'un ruban rouge, et une frange à glands.",
    // le velours change à peine d'un pixel à l'autre, comme un vrai tissu
    face: (u, v) => {
      const k = FONDATEUR[v][u];
      return "bnN".includes(k) ? mel(PAL_FONDATEUR[k], k === "N" ? "#122660" : "#2A55C8", bruit(u, v, 61) * 0.35) : C(PAL_FONDATEUR[k]);
    },
  },
  {
    id: "pionnier", nom: "Pionnier", rarete: "mythique", acces: "donateur", categorie: "Soutien", limite: 100,
    description: "Édition limitée : réservée aux 100 premiers joueurs qui ont soutenu SparnaCraft, elle ne sera jamais remise en vente. Une rose des vents d'or au-dessus des montagnes à l'aube, sur un velours bleu nuit.",
    face: (u, v) => {
      const k = PIONNIER[v][u];
      return k === "t" ? mel("#0E2440", "#183A63", bruit(u, v, 27) * 0.6 + (v / 15) * 0.3) : C(PAL_PIONNIER[k]);
    },
  },
  {
    id: "mecene", nom: "Mécène", rarete: "legendaire", acces: "donateur", categorie: "Soutien",
    description: "La cape des plus généreux : un velours pourpre bordé d'hermine, la grande couronne d'or sertie d'un rubis et de deux saphirs, des éclats d'or et une frange dorée.",
    face: (u, v) => C(PAL_MECENE[MECENE[v][u]]),
  },
  {
    id: "legende", nom: "Souverain", rarete: "mythique", acces: "donateur", categorie: "Soutien",
    description: "La cape du grade Commandant, la plus prestigieuse : un velours noir bordé d'or, la couronne sertie de rubis, deux ailes d'or autour d'une pierre de sang, et un reflet qui traverse la cape.",
    face: (u, v) => {
      const k = LEGENDE[v][u];
      return k === "k" ? mel("#0B0B0F", "#1E1A22", bruit(u, v, 14)) : C(PAL_LEGENDE[k]);
    },
  },
  {
    id: "equipe", nom: "Équipe", rarete: "mythique", acces: "equipe", categorie: "Équipe",
    description: "La cape de l'équipe du serveur.",
    face: (u, v) => {
      const bouclier = motif(["########", "#......#", "#.####.#", "#.#..#.#", "#.####.#", ".#....#.", "..#..#..", "...##..."], 1, 4);
      if (bouclier(u, v)) return C("#FFFFFF");
      return degrade([[0, "#E0283C"], [1, "#6E0A16"]], v / 15);
    },
  },
  {
    id: "singularite", nom: "Singularité", rarete: "mythique", acces: "unique", unique: true, categorie: "Uniques",
    description: "Un trou noir et son disque de lumière. Il n'en existe qu'une.",
    face: (u, v) => {
      const d = Math.sqrt((u - 4.5) ** 2 + ((v - 7.5) * 1.6) ** 2);
      if (d < 1.6) return C("#000000");
      if (d < 2.4) return C("#FFF4D6");
      if (d < 3.6) return mel("#FFB347", "#C2410C", (d - 2.4) / 1.2);
      if (bruit(u, v, 41) > 0.9) return C("#E0E7FF");
      return degrade([[0, "#0B0420"], [1, "#000000"]], d / 9);
    },
  },
  {
    id: "eclipse", nom: "Éclipse", rarete: "mythique", acces: "unique", unique: true, categorie: "Uniques",
    description: "Le soleil caché, sa couronne d'or tout autour. Pièce unique.",
    face: (u, v) => {
      const d = Math.sqrt((u - 4.5) ** 2 + (v - 6) ** 2);
      if (d < 2.6) return C("#050505");
      if (d < 3.4) return C("#FFE7A0");
      if (d < 4.6) return mel("#F2A900", "#5A1A08", (d - 3.4) / 1.2);
      return degrade([[0, "#2A0A06"], [1, "#0A0303"]], v / 15);
    },
  },
];

// la Mécène, pixel par pixel : 16 lignes de 10 lettres (hermine, couronne, velours, frange)
const PAL_MECENE = { O: "#FFE38A", o: "#E3A82B", d: "#8C5A0C", W: "#F6F2EA", k: "#1A1420", P: "#6A2A9C", p: "#4A1670", q: "#2E0B4D", r: "#E0364F", b: "#4FA3FF", s: "#FFF4C2" };
const MECENE = [
  "OdOdOdOdOd",
  "dWWkWWkWWd",
  "dWkWWkWWkd",
  "dPPPPPPPPd",
  "dPOPOOPOPd",
  "dPOOOOOOPd",
  "dPObrrbOPd",
  "dPOOOOOOPd",
  "dPooooooPd",
  "dPPPPPPPPd",
  "dPpPsPpPPd",
  "dpPpPpPspd",
  "dppppppppd",
  "dqpqpqpqpd",
  "OOOOOOOOOO",
  "OqOqOqOqOq",
];

// l'Étoile royale (id fondateur), pixel par pixel : velours bleu roi bordé d'or, l'étoile d'or au-dessus de sa couronne
// de laurier nouée d'un ruban rouge, deux éclats et une frange à glands
// le Pionnier, pixel par pixel : velours bleu nuit bordé d'or, la rose des vents d'or au-dessus des
// montagnes enneigées à l'aube, et la frange
const PAL_PIONNIER = { O: "#FFE38A", o: "#E3A82B", d: "#8C5A0C", s: "#FFFFFF", T: "#1F4F7A", a: "#F59A4A", A: "#FFC37A", m: "#5B6B8C", M: "#38425E", n: "#EAF2FF" };
const PIONNIER = ["OOOOOOOOOO","ottttttttO","otttOOttto","ottoOOotto","oOOOssOOOo","ottoOOotto","otttOOttto","oTTTTTTTTo","oAAAAAAAAo","oaaanMaaao","oaanMmMaao","oanMMmMMao","oMMmMMMmMo","oddddddddo","OOOOOOOOOO","OdOdOdOdOd"].map((l) => l.replace("ottttttttO", "otttttttto"));
const PAL_FONDATEUR = { O: "#FFE38A", o: "#E3A82B", d: "#8C5A0C", s: "#FFFBE8", b: "#1F46B8", n: "#16328A", N: "#0B1A4D", g: "#7CCB5E", G: "#3E8A3A", r: "#D8283E" };
const FONDATEUR = [
  "OOOOOOOOOO",
  "odNNNNNNdo",
  "onnnsOnnno",
  "onnnOonnno",
  "onOOOooono",
  "onbOOoobno",
  "oGbOOoobGo",
  "ogOObboogo",
  "oGnnnnnnGo",
  "ongnnnngno",
  "onngrrgnno",
  "onnrnnrnno",
  "onsnnnnsno",
  "oNNNNNNNNo",
  "OOOOOOOOOO",
  "OdOdOdOdOd",
];
// le Souverain (id legende), pixel par pixel : velours noir bordé d'or, la couronne sertie de rubis, les ailes d'or
// autour d'une grande pierre de sang, et un reflet qui traverse le bas de la cape
const PAL_LEGENDE = { O: "#FFE7A0", o: "#D9A532", d: "#7A5410", s: "#FFFFFF", r: "#E0364F", R: "#8A1428", m: "#3A3442" };
const LEGENDE = [
  "oOOOOOOOOo",
  "dkkkkkkkkd",
  "okOkOOkOko",
  "okOOrrOOko",
  "okddddddko",
  "okkkkkkkko",
  "oOkkkkkkOo",
  "oOOkkkkOOo",
  "odOOsrOOdo",
  "okdOrROdko",
  "okkdRRdkko",
  "okkkoommko",
  "okkkkmmkko",
  "okkkmmkkko",
  "OOOOOOOOOO",
  "dOdOdOdOdO",
];

/** Texture 64 × 32 d'une cape (et de ses élytres). */
function textureCape(cape) {
  const L = 64;
  const H = 32;
  const px = new Uint8Array(L * H * 4);
  const poser = (x, y, c) => px.set([c[0], c[1], c[2], 255], (y * L + x) * 4);
  const face = (u, v) => cape.face(Math.min(9, Math.max(0, u)), Math.min(15, Math.max(0, v)));
  const tranche = (u, v) => sombre(face(u, v), 0.7);
  for (let v = 0; v < 16; v++) {
    for (let u = 0; u < 10; u++) {
      poser(1 + u, 1 + v, face(u, v));
      poser(12 + u, 1 + v, sombre(face(9 - u, v), 0.55));
    }
    poser(0, 1 + v, tranche(0, v));
    poser(11, 1 + v, tranche(9, v));
  }
  for (let u = 0; u < 10; u++) {
    poser(1 + u, 0, tranche(u, 0));
    poser(11 + u, 0, tranche(u, 15));
  }
  for (let y = 0; y < 22; y++) {
    for (let x = 22; x < 46; x++) {
      let u;
      if (x < 24) u = 0;
      else if (x < 34) u = x - 24;
      else if (x < 36) u = 9;
      else u = 9 - (x - 36);
      const v = Math.round((Math.max(0, y - 2) / 19) * 15);
      const c = x >= 36 ? sombre(face(u, v), 0.6) : x < 24 || (x >= 34 && x < 36) || y < 2 ? tranche(u, v) : face(u, v);
      poser(x, y, c);
    }
  }
  return encoder(L, H, px);
}

// ───────────────────────── Chapeaux ─────────────────────────
// dessin(face, u, v) → couleur ou null (rien), sur le calque de la tête (8 × 8 par face) :
//   faces « dessus », « dessous », « devant », « arriere », « droite », « gauche » (côtés du joueur).
//   Sur les côtés : u de 0 à 7 vu de l'extérieur, v = 0 en haut de la tête.
//   Sur le dessus : v = 7 touche le devant. Autour de la tête, tour(face, u) va de 0 à 31.

const COTES = ["droite", "devant", "gauche", "arriere"];
const cote = (f) => COTES.includes(f);
const tour = (f, u) => COTES.indexOf(f) * 8 + u;

/** Un cône plein de a à b, du rayon r0 au rayon r1, sans écraser l'existant ; c(x, y, z) → couleur. */
function cone3d(vx, a, b, r0, r1, c) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d) || 1;
  for (let s = 0; s <= L; s += 0.3) {
    const t = s / L;
    const r = r0 + (r1 - r0) * t;
    const m = [0, 1, 2].map((k) => a[k] + d[k] * t);
    for (let x = Math.floor(m[0] - r); x <= Math.ceil(m[0] + r); x++)
      for (let y = Math.floor(m[1] - r); y <= Math.ceil(m[1] + r); y++)
        for (let z = Math.floor(m[2] - r); z <= Math.ceil(m[2] + r); z++)
          if (Math.hypot(x + 0.5 - m[0], y + 0.5 - m[1], z + 0.5 - m[2]) <= r + 0.15 && !vx.a(x, y, z)) vx.mettre(x, y, z, c(x, y, z));
  }
}

const CHAPEAUX = [
  {
    id: "bonnet", nom: "Bonnet de laine", rarete: "commun", acces: "libre", categorie: "Hiver",
    description: "Tout chaud, tricoté main, avec son revers blanc.",
    dessin: (f, u, v) => {
      if (f === "dessus") return (u + v) % 2 ? C("#C0392B") : C("#A93226");
      if (cote(f) && v <= 3) return v === 3 ? C("#EDE7DA") : (tour(f, u) + v) % 2 ? C("#C0392B") : C("#A93226");
      return null;
    },
  },
  {
    id: "casquette", nom: "Casquette", rarete: "commun", acces: "libre", categorie: "Quotidien",
    description: "La casquette bleue de tous les jours, logo blanc devant.",
    dessin: (f, u, v) => {
      if (f === "dessus") return u >= 3 && u <= 4 && v >= 3 && v <= 4 ? C("#FFFFFF") : v >= 6 ? C("#1F4FA8") : C("#2D6CDF");
      if (f === "devant") return v <= 1 ? (u >= 3 && u <= 4 && v === 0 ? C("#FFFFFF") : C("#2D6CDF")) : v === 2 ? C("#1A3F86") : null;
      if (cote(f) && v <= 1) return C("#2D6CDF");
      return null;
    },
  },
  {
    id: "bandeau", nom: "Bandeau", rarete: "commun", acces: "libre", categorie: "Sport",
    description: "Le bandeau rouge des sportifs, noué derrière la tête.",
    dessin: (f, u, v) => {
      if (cote(f) && (v === 2 || v === 3)) return C("#E53935");
      if (f === "arriere" && (u === 3 || u === 4) && v >= 4 && v <= 5) return C("#C62828");
      return null;
    },
  },
  {
    id: "pirate", nom: "Bandana pirate", rarete: "commun", acces: "libre", categorie: "Aventure",
    description: "Noir à pois blancs : à l'abordage !",
    dessin: (f, u, v) => {
      const pois = (a, b) => (a % 3 === 1 && b % 3 === 1 ? C("#F5F5F5") : C("#1B1B1B"));
      if (f === "dessus") return pois(u, v);
      if (cote(f) && v <= 2) return pois(tour(f, u), v);
      if (f === "arriere" && u >= 5 && u <= 6 && v >= 3 && v <= 5) return C("#1B1B1B");
      return null;
    },
  },
  {
    id: "aviateur", nom: "Lunettes d'aviateur", rarete: "rare", acces: "points", categorie: "Aventure",
    description: "Cuir et verres teintés, relevées sur le front.",
    dessin: (f, u, v) => {
      if (f === "devant" && (v === 1 || v === 2)) {
        if ((u >= 1 && u <= 2) || (u >= 5 && u <= 6)) return v === 1 ? C("#9FE2FF") : C("#5AB8E0");
        return C("#B08D57");
      }
      if (cote(f) && v === 2) return C("#5D4037");
      return null;
    },
  },
  {
    id: "mineur", nom: "Casque de mineur", rarete: "rare", acces: "points", categorie: "Travail",
    description: "Jaune, solide, et sa lampe pour descendre à la mine.",
    dessin: (f, u, v) => {
      if (f === "dessus") return u === 3 || u === 4 ? C("#E0AE1F") : C("#F2C230");
      if (f === "devant" && v <= 2) return u >= 3 && u <= 4 && v >= 1 ? C("#FFF8C4") : (u === 2 || u === 5) && v >= 1 ? C("#8C8C8C") : C("#F2C230");
      if (cote(f) && v <= 2) return v === 2 ? C("#C99A1A") : C("#F2C230");
      return null;
    },
  },
  {
    id: "fleurs", nom: "Couronne de fleurs", rarete: "rare", acces: "points", categorie: "Nature",
    description: "Des fleurs des champs tressées tout autour de la tête.",
    dessin: (f, u, v) => {
      if (!cote(f) || v !== 1) return f === "dessus" && (u === 0 || u === 7 || v === 0 || v === 7) && (u + v) % 3 === 0 ? C("#66BB6A") : null;
      const t = tour(f, u);
      return t % 3 === 1 ? C(["#FF6FA3", "#FFD54F", "#FFFFFF", "#7EB6FF"][Math.floor(t / 3) % 4]) : C("#4CAF50");
    },
  },
  {
    id: "audio", nom: "Casque audio", rarete: "rare", acces: "points", categorie: "Tech",
    description: "Ta musique partout, même en minant.",
    dessin: (f, u, v) => {
      if (f === "dessus" && (u === 0 || u === 7) === false && v >= 3 && v <= 4) return C("#222428");
      if (f === "dessus" && v >= 3 && v <= 4) return C("#222428");
      if ((f === "droite" || f === "gauche") && v >= 3 && v <= 6 && u >= 2 && u <= 5) return u >= 3 && u <= 4 && v >= 4 && v <= 5 ? C("#FF4081") : C("#33363B");
      if ((f === "droite" || f === "gauche") && v <= 2 && u >= 3 && u <= 4) return C("#222428");
      return null;
    },
  },
  {
    id: "noel", nom: "Bonnet de Noël", rarete: "rare", acces: "points", categorie: "Hiver",
    description: "Le bonnet rouge bien ajusté et son revers de fourrure, et sa longue pointe qui part vers l'arrière et retombe dans le dos, jusqu'au pompon blanc.",
    forme3d: (vx) => {
      const rouge = (x, y, z) => (((x * 3 + y * 5 + z * 7) % 9 + 9) % 9 === 0 ? "#B71C1C" : y >= 10 ? "#E53935" : "#D32F2F");
      const fourrure = (x, y, z) => (((x + y * 2 + z) % 3 + 3) % 3 === 0 ? "#E6E6E6" : "#FFFFFF");
      // le tour de la tête, sur la coque du calque (pas plus large que la tête) : le revers de
      // fourrure sur le front, et le rouge au-dessus
      for (let y = 5; y <= 7; y++) {
        const c = y === 7 ? rouge : fourrure;
        for (let x = -5; x <= 4; x++) vx.mettre(x, y, -5, c(x, y, -5)), vx.mettre(x, y, 4, c(x, y, 4));
        for (let z = -4; z <= 3; z++) vx.mettre(-5, y, z, c(-5, y, z)), vx.mettre(4, y, z, c(4, y, z));
      }
      for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, 8, z, rouge(x, 8, z));
      // la pointe : elle monte un peu, part vers l'arrière, puis retombe le long du dos
      cone3d(vx, [0, 8.3, -0.5], [0, 9.6, -3], 2.9, 2.1, rouge);
      cone3d(vx, [0, 9.6, -3], [0, 10.4, -6.5], 2.1, 1.4, rouge);
      cone3d(vx, [0, 10.4, -6.5], [0, 8.8, -10], 1.4, 0.95, rouge);
      cone3d(vx, [0, 8.8, -10], [0, 4.6, -11.8], 0.95, 0.6, rouge);
      cone3d(vx, [0, 3.5, -12.2], [0, 3.5, -12.19], 1.5, 1.5, fourrure);
    },
  },
  {
    id: "chevalier", nom: "Casque de chevalier", rarete: "epique", acces: "points", categorie: "Médiéval", visage: true,
    description: "Fer poli, visière fendue et un plumet rouge.",
    dessin: (f, u, v) => {
      const fer = mel("#B0B6BE", "#8A9099", bruit(u + COTES.indexOf(f) * 9, v, 51));
      if (f === "dessus") return u === 3 || u === 4 ? C("#C62828") : fer;
      if (f === "dessous") return null;
      if (f === "devant") {
        if (v === 3 && u >= 1 && u <= 6) return C("#15171A");
        if (v === 5 && u % 2 === 1 && u >= 2 && u <= 5) return C("#2A2D31");
        if (u === 3 || u === 4) return sombre(fer, 0.85);
      }
      return fer;
    },
  },
  {
    id: "create", nom: "Lunettes de l'ingénieur", rarete: "epique", acces: "points", categorie: "Create",
    description: "Lunettes de laiton et rivets : de quoi construire n'importe quelle machine.",
    dessin: (f, u, v) => {
      if (f === "devant" && v >= 1 && v <= 3) {
        const verre = (c) => (u - c) ** 2 + (v - 2) ** 2;
        if (verre(1.5) < 1.1 || verre(5.5) < 1.1) return v === 1 ? C("#FFD08A") : C("#FFB74D");
        if (verre(1.5) < 2.6 || verre(5.5) < 2.6) return C("#C8A24A");
        return v === 2 ? C("#6D4C2F") : null;
      }
      if (cote(f) && v === 2) return tour(f, u) % 4 === 0 ? C("#E3C16F") : C("#6D4C2F");
      return null;
    },
  },
  {
    id: "sorciere", nom: "Chapeau de sorcière", rarete: "epique", acces: "points", categorie: "Magie",
    description: "Violet nuit, ruban d'or et boucle brillante.",
    dessin: (f, u, v) => {
      if (f === "dessus") return (u === 3 || u === 4) && (v === 3 || v === 4) ? C("#7B1FA2") : C("#4A148C");
      if (cote(f) && v <= 1) return bruit(tour(f, u), v, 52) > 0.9 ? C("#FFE082") : C("#4A148C");
      if (cote(f) && v === 2) return f === "devant" && u >= 3 && u <= 4 ? C("#FFE082") : C("#FFB300");
      return null;
    },
  },
  {
    id: "astronaute", nom: "Casque d'astronaute", rarete: "epique", acces: "points", categorie: "Espace", visage: true,
    description: "Visière bleue, coque blanche : prêt pour le décollage.",
    dessin: (f, u, v) => {
      if (f === "devant" && u >= 1 && u <= 6 && v >= 1 && v <= 5) return u === 2 && v === 1 ? C("#E3F2FD") : degrade([[0, "#42A5F5"], [1, "#0D47A1"]], v / 5);
      if (f === "dessous") return null;
      if ((f === "droite" || f === "gauche") && u >= 3 && u <= 4 && v >= 3 && v <= 4) return C("#90A4AE");
      return bruit(u, v, 53) > 0.9 ? C("#CFD8DC") : C("#ECEFF1");
    },
  },
  {
    id: "couronne", nom: "Couronne d'or", rarete: "legendaire", acces: "points", categorie: "Royauté",
    description: "De l'or massif, un rubis devant, des saphirs sur les côtés.",
    dessin: (f, u, v) => {
      if (f === "dessus") return u === 0 || u === 7 || v === 0 || v === 7 ? C("#F2C14E") : null;
      if (!cote(f)) return null;
      if (v === 0) return u % 3 === 0 ? C("#FFE08A") : null;
      if (v === 1) return f === "devant" && (u === 3 || u === 4) ? C("#E53935") : (f === "droite" || f === "gauche") && (u === 3 || u === 4) ? C("#1E88E5") : C("#F2C14E");
      if (v === 2) return C("#C9962A");
      return null;
    },
  },
  {
    id: "aureole", nom: "Auréole", rarete: "legendaire", acces: "vote", categorie: "Céleste",
    description: "Un anneau de lumière au-dessus de la tête. Palier de vote du mois.",
    dessin: (f, u, v) => {
      if (f !== "dessus") return null;
      const bord = ((u === 1 || u === 6) && v >= 1 && v <= 6) || ((v === 1 || v === 6) && u >= 1 && u <= 6);
      return bord ? ((u + v) % 2 ? C("#FFF59D") : C("#FFEB3B")) : null;
    },
  },
  {
    id: "couronne-fondateur", nom: "Couronne du Fondateur", rarete: "mythique", acces: "unique", unique: true, categorie: "Uniques",
    description: "Velours violet, or et diamants. Une seule existe, pour un seul joueur.",
    dessin: (f, u, v) => {
      if (f === "dessus") return u === 0 || u === 7 || v === 0 || v === 7 ? C("#FFD54F") : (u + v) % 2 ? C("#4A148C") : C("#5E1BA3");
      if (!cote(f)) return null;
      if (v === 0) return u % 2 === 0 ? C("#FFFFFF") : C("#FFD54F");
      if (v === 1) return u % 4 === 1 ? C("#80DEEA") : C("#FFD54F");
      if (v === 2) return u % 2 ? C("#FFFFFF") : C("#E0B23A");
      return null;
    },
  },
];

/** Texture 64 × 64 (format skin) où seul le calque de la tête est dessiné. */
function textureChapeau(ch) {
  const L = 64;
  const px = new Uint8Array(L * L * 4);
  const faces = { dessus: [40, 0], dessous: [48, 0], droite: [32, 8], devant: [40, 8], gauche: [48, 8], arriere: [56, 8] };
  for (const [f, [x0, y0]] of Object.entries(faces)) {
    for (let v = 0; v < 8; v++) {
      for (let u = 0; u < 8; u++) {
        const c = ch.dessin(f, u, v);
        if (c) px.set([c[0], c[1], c[2], 255], ((y0 + v) * L + x0 + u) * 4);
      }
    }
  }
  return encoder(L, L, px);
}

// ───────────────────────── Ailes ─────────────────────────
// dessin(u, v) → couleur ou null (transparent) sur la face extérieure d'une aile (10 × 20) :
// u = 0 au bout de l'aile, u = 9 contre le dos ; v = 0 en haut. Les élytres sont dessinées en
// découpe : ce qui est vide ne se voit pas (la forme de l'aile).

/** Forme des plumes : longues contre le dos, plus courtes au bout, bas dentelé. */
const plume = (u, v) => v < 12 + Math.round(u * 0.85) - (u % 2 === 0 ? 1 : 0);
/** Les « doigts » d'une aile de chauve-souris : des os en éventail depuis l'épaule (u 9, v 0). */
const OS = [[0, 1], [1, 9], [3, 15], [6, 18]];
function surSegment(u, v, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = borne(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(u - (ax + t * dx), v - (ay + t * dy)) < 0.62;
}
/** Un os de l'aile passe-t-il ici ? */
const os = (u, v) => OS.some((b) => surSegment(u, v, [9, 0], b));
/** Membrane : sous le premier os, et festonnée entre les bouts des doigts. */
function membrane(u, v) {
  if (os(u, v)) return true;
  // entre deux doigts voisins, le bord remonte en arc
  const bouts = [...OS].reverse(); // du dos vers le bout de l'aile
  let fond = 19;
  for (let i = 0; i < bouts.length; i++) {
    const [x1, y1] = i === 0 ? [9, 19] : bouts[i - 1];
    const [x2, y2] = bouts[i];
    if (u <= x1 && u >= x2) {
      const t = (u - x2) / (x1 - x2 || 1);
      fond = y2 + (y1 - y2) * t - Math.sin(t * Math.PI) * 3;
    }
  }
  return v < fond;
}
/** Forme d'aile de papillon : deux lobes. */
const papillon = (u, v) => (v < 10 ? v > 0 || u > 2 : v < 19 - Math.abs(u - 6) * 1.3);

const AILES = [
  {
    id: "plumes-blanches", nom: "Plumes blanches", rarete: "commun", acces: "libre", categorie: "Plumes",
    description: "Des ailes d'oiseau toutes simples, blanches comme la neige.",
    dessin: (u, v) => (plume(u, v) ? ((v + u) % 4 === 0 ? C("#CFD8DC") : C("#F5F7F8")) : null),
  },
  {
    id: "plumes-grises", nom: "Plumes grises", rarete: "commun", acces: "libre", categorie: "Plumes",
    description: "Le gris du pigeon voyageur : sobre et efficace.",
    dessin: (u, v) => (plume(u, v) ? (v % 4 === 3 ? C("#616161") : mel("#9E9E9E", "#7D7D7D", v / 19)) : null),
  },
  {
    id: "feuilles", nom: "Ailes de feuilles", rarete: "commun", acces: "libre", categorie: "Nature",
    description: "Des feuilles cousues ensemble, l'esprit de la forêt.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      if ((u + v * 2) % 7 === 0) return C("#1B5E20");
      return bruit(u, v, 61) > 0.5 ? C("#4CAF50") : C("#388E3C");
    },
  },
  {
    id: "monarque", nom: "Monarque", rarete: "rare", acces: "points", categorie: "Insectes",
    description: "Le grand papillon orange veiné de noir.",
    dessin: (u, v) => {
      if (!papillon(u, v)) return null;
      const bord = !papillon(u, v + 1) || !papillon(u - 1, v) || v === 0;
      if (bord) return (u + v) % 3 === 0 ? C("#FFFFFF") : C("#111111");
      if (u % 3 === 0 || v === 10) return C("#1A1A1A");
      return mel("#FFA726", "#E65100", v / 19);
    },
  },
  {
    id: "chauve-souris", nom: "Chauve-souris", rarete: "rare", acces: "points", categorie: "Nuit",
    description: "Une membrane sombre tendue sur des os fins.",
    dessin: (u, v) => {
      if (!membrane(u, v)) return null;
      if (os(u, v)) return C("#1B0F0B");
      if (v === 0) return C("#2B1A14");
      return mel("#5D4037", "#3E2723", v / 19);
    },
  },
  {
    id: "libellule", nom: "Libellule", rarete: "rare", acces: "points", categorie: "Insectes",
    description: "Fines et irisées, avec leur réseau de nervures.",
    dessin: (u, v) => {
      if (v > 15 - Math.abs(u - 5) * 0.6) return null;
      if (u % 3 === 0 || v % 4 === 0) return C("#4FC3F7");
      return (u + v) % 5 === 0 ? C("#E1F5FE") : C("#B3E5FC");
    },
  },
  {
    id: "corbeau", nom: "Corbeau", rarete: "rare", acces: "points", categorie: "Nuit",
    description: "Noires aux reflets bleus, comme l'oiseau des légendes.",
    dessin: (u, v) => (plume(u, v) ? (v % 3 === 2 ? C("#263844") : mel("#1A1A1A", "#0C0C0C", v / 19)) : null),
  },
  {
    id: "abeille", nom: "Abeille", rarete: "rare", acces: "points", categorie: "Insectes",
    description: "Petites, translucides et bourdonnantes.",
    dessin: (u, v) => {
      if (v > 13 - Math.abs(u - 4) * 0.5) return null;
      if (u % 4 === 0 || v % 5 === 0) return C("#3E2723");
      return C("#FFF9C4");
    },
  },
  {
    id: "morpho", nom: "Morpho bleu", rarete: "rare", acces: "points", categorie: "Insectes",
    description: "Le papillon bleu électrique des forêts tropicales.",
    dessin: (u, v) => {
      if (!papillon(u, v)) return null;
      if (!papillon(u, v + 1) || !papillon(u - 1, v) || v === 0) return u % 3 === 1 ? C("#FFFFFF") : C("#0A0A0A");
      return degrade([[0, "#90CAF9"], [0.5, "#1E88E5"], [1, "#0D47A1"]], (9 - u) / 9);
    },
  },
  {
    id: "demon", nom: "Ailes de démon", rarete: "epique", acces: "points", categorie: "Nuit",
    description: "Rouge sang et os noirs, des pointes à chaque doigt.",
    dessin: (u, v) => {
      if (!membrane(u, v)) return null;
      if (os(u, v)) return v < 2 ? C("#FF5252") : C("#140404");
      return mel("#B71C1C", "#4A0000", v / 19);
    },
  },
  {
    id: "phenix", nom: "Phénix", rarete: "epique", acces: "points", categorie: "Légendes",
    description: "Des plumes de feu qui renaissent de leurs cendres.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      const t = v / 19 + bruit(u, v, 62) * 0.15;
      return degrade([[0, "#FFF59D"], [0.35, "#FFB300"], [0.7, "#F4511E"], [1, "#B71C1C"]], t);
    },
  },
  {
    id: "givre-ailes", nom: "Ailes de givre", rarete: "epique", acces: "points", categorie: "Éléments",
    description: "Taillées dans la glace, des cristaux plein les plumes.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      if ((u + v) % 6 === 0 || (u - v + 40) % 6 === 0) return C("#FFFFFF");
      return mel("#E1F5FE", "#81D4FA", v / 19);
    },
  },
  {
    id: "mecaniques", nom: "Ailes mécaniques", rarete: "epique", acces: "points", categorie: "Create",
    description: "Plaques de laiton et de cuivre, rivets et petite roue dentée.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      const roue = (u - 6) ** 2 + (v - 5) ** 2;
      if (roue < 1.2) return C("#3A2810");
      if (roue < 4.5) return C("#E3C16F");
      if (v % 5 === 0) return C("#6E4E22");
      if (u % 4 === 1 && v % 5 === 2) return C("#F5DFA0");
      return Math.floor(v / 5) % 2 ? C("#C87533") : C("#B5893A");
    },
  },
  {
    id: "fee", nom: "Ailes de fée", rarete: "epique", acces: "points", categorie: "Magie",
    description: "Rose et lavande, avec des paillettes qui scintillent.",
    dessin: (u, v) => {
      if (!papillon(u, v)) return null;
      if (bruit(u, v, 63) > 0.85) return C("#FFFFFF");
      return mel("#F8BBD0", "#D1C4E9", (u + v) / 28);
    },
  },
  {
    id: "paon", nom: "Paon", rarete: "epique", acces: "points", categorie: "Plumes",
    description: "Vert et bleu, avec les yeux dorés au bout des plumes.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      const oeil = (u % 4 - 1.5) ** 2 + ((v % 7) - 4) ** 2;
      if (v > 6 && oeil < 0.8) return C("#0D47A1");
      if (v > 6 && oeil < 2.2) return C("#FFC107");
      return mel("#00897B", "#004D40", v / 19);
    },
  },
  {
    id: "dragon", nom: "Ailes de dragon", rarete: "legendaire", acces: "points", categorie: "Légendes",
    description: "Écailles émeraude et membrane épaisse : la puissance à l'état pur.",
    dessin: (u, v) => {
      if (!membrane(u, v)) return null;
      if (os(u, v)) return v < 2 ? C("#C8E6C9") : C("#0B2E1D");
      if (v < 4) return (u + v) % 2 ? C("#6EE7A8") : C("#1B8A5A");
      return mel("#2E7D32", "#0F3D27", v / 19);
    },
  },
  {
    id: "aurore-ailes", nom: "Ailes d'aurore", rarete: "legendaire", acces: "vote", categorie: "Ciel",
    description: "Les lumières du Nord prises dans des plumes. Palier de vote du mois.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      const fond = mel("#0B1033", "#07141F", v / 19);
      const d = Math.abs(v - (Math.sin(u * 0.8) * 2 + 7));
      if (d < 1.3) return mel(fond, "#5CFFB0", 1 - d / 1.5);
      const d2 = Math.abs(v - (Math.sin(u * 0.6 + 2) * 2 + 13));
      if (d2 < 1.1) return mel(fond, "#B47CFF", 1 - d2 / 1.3);
      return fond;
    },
  },
  {
    id: "cristal", nom: "Ailes de cristal", rarete: "legendaire", acces: "points", categorie: "Magie",
    description: "De l'améthyste taillée en facettes qui renvoient la lumière.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      if ((u + v) % 5 === 0) return C("#EDE7F6");
      return Math.floor((u + v) / 3) % 2 ? C("#9575CD") : C("#7E57C2");
    },
  },
  {
    id: "or", nom: "Ailes d'or", rarete: "mythique", acces: "donateur", categorie: "Soutien",
    description: "Des plumes d'or fin, pour les plus grands soutiens du serveur.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      if ((v + u) % 5 === 0) return C("#FFF8E1");
      return mel("#FFD54F", "#FF8F00", v / 19);
    },
  },
  {
    id: "neant", nom: "Ailes du Néant", rarete: "mythique", acces: "unique", unique: true, categorie: "Uniques",
    description: "Faites de vide et de particules violettes. Un seul exemplaire.",
    dessin: (u, v) => {
      if (!membrane(u, v)) return null;
      if (!membrane(u, v + 1) || v === 0) return C("#B388FF");
      const n = bruit(u, v, 64);
      if (n > 0.88) return C("#7C4DFF");
      if (n > 0.8) return C("#311B92");
      return C("#050308");
    },
  },
  {
    id: "seraphin", nom: "Séraphin", rarete: "mythique", acces: "unique", unique: true, categorie: "Uniques",
    description: "Trois rangs de plumes blanches bordées d'or. Pièce unique.",
    dessin: (u, v) => {
      if (!plume(u, v)) return null;
      if (v % 6 === 5 || !plume(u, v + 1)) return C("#FFD54F");
      return v % 6 === 0 ? C("#FFE9A8") : C("#FFFFFF");
    },
  },
];

/** Texture d'élytres 64 × 32 (boîte 10 × 20 × 2 en (22, 0)) : face extérieure, intérieur, tranches. */
function textureAiles(a) {
  const L = 64;
  const H = 32;
  const px = new Uint8Array(L * H * 4);
  const poser = (x, y, c) => px.set([c[0], c[1], c[2], 255], (y * L + x) * 4);
  for (let v = 0; v < 20; v++) {
    for (let u = 0; u < 10; u++) {
      const c = a.dessin(u, v);
      if (!c) continue;
      poser(24 + u, 2 + v, c); // extérieur
      poser(36 + (9 - u), 2 + v, sombre(c, 0.72)); // intérieur
      if (u === 0) poser(22, 2 + v, sombre(c, 0.8)), poser(23, 2 + v, sombre(c, 0.8));
      if (u === 9) poser(34, 2 + v, sombre(c, 0.8)), poser(35, 2 + v, sombre(c, 0.8));
      if (v === 0) poser(24 + u, 0, sombre(c, 0.85)), poser(24 + u, 1, sombre(c, 0.85));
      if (!a.dessin(u, v + 1)) poser(34 + u, 0, sombre(c, 0.6)), poser(34 + u, 1, sombre(c, 0.6));
    }
  }
  return encoder(L, H, px);
}

/** Ce qui se porte dans le dos, en texture 64 × 64 (format skin) où seul le calque du corps (la
 *  « veste ») est dessiné : le serveur le pose sur le skin, ça se voit en jeu sans mod. Les ailes
 *  sans dessin de dos y sont repliées : chaque aile, réduite, part de l'épaule le long du dos. */
function textureDos(a) {
  const L = 64;
  const px = new Uint8Array(L * L * 4);
  const faces = { dessus: [20, 32, 8, 4], dessous: [28, 32, 8, 4], droite: [16, 36, 4, 12], devant: [20, 36, 8, 12], gauche: [28, 36, 4, 12], arriere: [32, 36, 8, 12] };
  const dos =
    a.dos ||
    ((f, u, v) => {
      if (f !== "arriere") return null;
      const x = u < 4 ? u : 7 - u; // 0 au bord, 3 contre la colonne
      return a.dessin(Math.round(x * 3), Math.round((v * 19) / 11));
    });
  for (const [f, [x0, y0, l, h]] of Object.entries(faces)) {
    for (let v = 0; v < h; v++) {
      for (let u = 0; u < l; u++) {
        const c = dos(f, u, v);
        if (c) px.set([c[0], c[1], c[2], 255], ((y0 + v) * L + x0 + u) * 4);
      }
    }
  }
  return encoder(L, L, px);
}

// ───────────────────────── Écriture ─────────────────────────

const { modele } = require("./modeles-3d");
fs.rmSync(path.join(SORTIE, "modeles"), { recursive: true, force: true });
fs.mkdirSync(path.join(SORTIE, "modeles"), { recursive: true });

// ───────────────────────── Styles (comme les styles d'une tenue) ─────────────────────────
// Chaque cosmétique en 3D se porte en plusieurs styles : le joueur choisit le sien sur le site.
// Les personnages (outils/personnages.js) ont leurs styles dessinés à la main ; tous les autres
// reçoivent ces styles de couleur, qui gardent les ombres et les détails du modèle d'origine.
const lum = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const surDegrade = (arrets) => (rgb) => degrade(arrets, Math.pow(lum(rgb), 0.85));
function teinte(rgb, degres, sat = 1) {
  const [r, g, b] = rgb.map((x) => x / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  h = (h + degres / 360) % 1;
  s = Math.min(1, s * sat);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const canal = (t) => {
    t = (t + 1) % 1;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  return s === 0 ? [l, l, l].map((x) => Math.round(x * 255)) : [canal(h + 1 / 3), canal(h), canal(h - 1 / 3)].map((x) => Math.round(x * 255));
}
// Comment s'obtient un style : « inclus » (avec le cosmétique), « jetons » (s'achète, prix selon la
// rareté du cosmétique), « vote » (un palier de vote du mois le débloque : votes.json, « styles » ou
// « familles » du palier). Du plus courant au plus rare, pour donner envie.
const saturation = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
const NEON_GRIS = surDegrade([[0, "#12002A"], [0.45, "#C724FF"], [0.8, "#00E5FF"], [1, "#E8FFFE"]]);
const STYLES_AUTO = [
  { id: "ombre", nom: "Ombre", acces: "inclus", filtre: surDegrade([[0, "#07060D"], [0.55, "#3A2F7A"], [1, "#C9BCFF"]]) },
  { id: "givre", nom: "Givre", acces: "inclus", filtre: surDegrade([[0, "#0A2440"], [0.5, "#4FB3E8"], [1, "#F4FCFF"]]) },
  { id: "jade", nom: "Jade", acces: "jetons", filtre: surDegrade([[0, "#03251A"], [0.5, "#1FA968"], [1, "#E4FFF2"]]) },
  { id: "braise", nom: "Braise", acces: "jetons", filtre: surDegrade([[0, "#1E0303"], [0.5, "#D6331A"], [1, "#FFE08A"]]) },
  { id: "or", nom: "Or pur", acces: "jetons", fois: 2, filtre: surDegrade([[0, "#3B2405"], [0.5, "#D99A1E"], [1, "#FFF6D2"]]) },
  // le Néon tourne les couleurs ; le noir, le blanc et les gris (qu'une teinte ne change pas)
  // passent en dégradé néon, pour que le style se voie sur tous les cosmétiques
  { id: "neon", nom: "Néon", acces: "vote", famille: "neon", filtre: (rgb) => (saturation(rgb) < 0.18 ? NEON_GRIS(rgb) : teinte(rgb, 165, 1.5)) },
];
/** Prix d'un style en jetons, selon la rareté du cosmétique (× « fois » pour les plus beaux). */
const PRIX_STYLE = { commun: 8, rare: 12, epique: 25, legendaire: 45, mythique: 80 };

/** La couleur qui domine un modèle (le plus de volume), pour la pastille du style. */
function couleurDominante(m) {
  const vol = new Map();
  for (const p of m.parties) for (const [x1, y1, z1, x2, y2, z2, c] of p.cubes) vol.set(c, (vol.get(c) || 0) + (x2 - x1) * (y2 - y1) * (z2 - z1));
  return [...vol].sort((a, b) => b[1] - a[1])[0]?.[0] || "#888888";
}

/** Le cosmétique vu dans un style : son dessin (pour la texture) et ce que reçoit le modèle 3D. */
function enStyle(c, s) {
  if (!s) return { tex: c, mod: c };
  // le dessin reçoit le style (forme, palette) ; un style de couleur teinte en plus la texture,
  // et le modèle 3D (son filtre est appliqué voxel par voxel dans modeles-3d.js)
  const p = (fn) => fn && ((...a) => fn(...a, s));
  const perso = { ...c, dessin: p(c.dessin), dos: p(c.dos) };
  if (!s.filtre) return { tex: perso, mod: perso };
  const f = (fn) => fn && ((...a) => {
    const k = fn(...a);
    return k && s.filtre(k);
  });
  return { tex: { ...perso, dessin: f(perso.dessin), dos: f(perso.dos) }, mod: perso };
}

// ───── Les cosmétiques décrits seulement en 3D (forme3d) : leur dessin sur le skin s'en déduit ─────
// Pour le jeu sans mod, chaque pixel du calque du skin prend la couleur du premier voxel trouvé
// juste devant lui (3 px au plus), dans la direction de sa face.
const { Voxels, MASQUES: MASQUES_RELIEF } = require("./modeles-3d");
const RAYONS_TETE = {
  devant: (u, v, k) => [-4 + u, 7 - v, 4 + k],
  arriere: (u, v, k) => [3 - u, 7 - v, -5 - k],
  droite: (u, v, k) => [-5 - k, 7 - v, -4 + u],
  gauche: (u, v, k) => [4 + k, 7 - v, 3 - u],
  dessus: (u, v, k) => [-4 + u, 8 + k, -4 + v],
};
const RAYONS_CORPS = {
  arriere: (u, v, k) => [3 - u, 11 - v, -3 - k],
  devant: (u, v, k) => [-4 + u, 11 - v, 2 + k],
  droite: (u, v, k) => [-5 - k, 11 - v, -2 + u],
  gauche: (u, v, k) => [4 + k, 11 - v, 1 - u],
  dessus: (u, v, k) => [-4 + u, 12 + k, -2 + v],
};
function depuis3d(c, type) {
  if (!c.forme3d) return c;
  const caches = new Map();
  const voxels = (s) => {
    const cle = (s && s.id) || "";
    if (!caches.has(cle)) {
      const vx = new Voxels();
      c.forme3d(vx, s || (c.styles && c.styles[0]) || {});
      if (type === "ailes") vx.plafonner(); // comme le modèle 3D : rien au-dessus de la tête
      caches.set(cle, vx);
    }
    return caches.get(cle);
  };
  const rayons = type === "ailes" ? RAYONS_CORPS : RAYONS_TETE;
  const lire = (f, u, v, s) => {
    const r = rayons[f];
    if (!r) return null;
    const vx = voxels(s);
    for (let k = 0; k < 3; k++) {
      const col = vx.couleur(...r(u, v, k));
      if (col) return hex(col);
    }
    return null;
  };
  return type === "ailes" ? { ...c, dos: lire } : { ...c, dessin: lire };
}

const catalogue = [];
/** Les styles { id, auto: true } d'un cosmétique : le style de couleur de ce nom (Ombre, Givre…). */
function stylesChoisis(c) {
  if (!c.styles || !c.styles.some((s) => s.auto)) return c;
  return { ...c, styles: c.styles.map((s) => (s.auto ? STYLES_AUTO.find((a) => a.id === s.id) : s)) };
}

function ecrire(liste, type, dossier, texture) {
  fs.mkdirSync(path.join(SORTIE, dossier), { recursive: true });
  for (const c0 of liste) {
    const c = depuis3d(stylesChoisis(c0), type);
    // le style par défaut : le premier style dessiné à la main, ou l'original ; « stylesCouleur » :
    // les styles de couleur s'ajoutent aux styles de forme (une épée dans le dos ou à la ceinture…)
    // les cosmétiques dessinés par le joueur (cape sur mesure, drapeau de faction) n'ont pas de styles
    const styles = type === "cape" || c.surMesure ? [] : c.styles ? [...c.styles, ...(c.stylesCouleur ? STYLES_AUTO : [])] : [{ id: "origine", nom: "Original" }, ...STYLES_AUTO];
    const parDefaut = c.styles ? c.styles[0] : null;
    const infosStyle = (s) => {
      const acces = s.acces || "inclus";
      const r = { id: s.id, nom: s.nom, acces };
      if (acces === "jetons") r.prix = s.prix || PRIX_STYLE[c.rarete || "commun"] * (s.fois || 1);
      if (s.famille) r.famille = s.famille;
      return r;
    };
    const base = enStyle(c, parDefaut);
    fs.writeFileSync(path.join(SORTIE, dossier, c.id + ".png"), texture(base.tex));
    // le vrai modèle 3D (chapeaux, masques, objets de dos) : outils/modeles-3d.js
    const m = modele(type, base.mod, parDefaut);
    if (m) fs.writeFileSync(path.join(SORTIE, "modeles", c.id + ".json"), JSON.stringify(m));
    const { face, dessin, dos, relief, forme3d, dos3d, stylesCouleur, styles: _s, ...infos } = c;
    if (m) infos.modele = m.parties.reduce((n, p) => n + p.cubes.length, 0);
    if (infos.acces === "points") infos.prix = c.prix || PRIX[infos.rarete];
    // les vraies ailes ont aussi une texture d'élytres (ouvertes quand le joueur porte des élytres)
    const ailes = type === "ailes" && dessin;
    if (ailes) {
      fs.writeFileSync(path.join(SORTIE, dossier, c.id + ".elytres.png"), textureAiles(base.tex));
      infos.elytres = true;
    }
    // les autres styles : une texture et un modèle chacun, « <id>--<style> »
    if (m) {
      infos.styles = styles.map((s, i) => {
        if (i === 0) return { ...infosStyle(s), acces: "inclus", teinte: couleurDominante(m) };
        const v = enStyle(c, s);
        const ms = modele(type, v.mod, s);
        const cle = `${c.id}--${s.id}`;
        fs.writeFileSync(path.join(SORTIE, dossier, cle + ".png"), texture(v.tex));
        fs.writeFileSync(path.join(SORTIE, "modeles", cle + ".json"), JSON.stringify(ms));
        if (ailes) fs.writeFileSync(path.join(SORTIE, dossier, cle + ".elytres.png"), textureAiles(v.tex));
        return { ...infosStyle(s), teinte: couleurDominante(ms) };
      });
    }
    catalogue.push({ ...infos, type });
  }
}
// les cosmétiques « culture » (histoire, mythes, clins d'œil) : outils/cosmetiques-culture.js
const CULTURE = require("./cosmetiques-culture")({ C, hex, mel, sombre, degrade, bruit, motif, borne, cote, tour, COTES, plume, membrane, os, papillon });
// les grands personnages et leurs styles dessinés à la main : outils/personnages.js
const PERSONNAGES = require("./personnages")({ C, bruit });
// la saison 3 (jeux, mangas, séries, films, idées originales) et les épées refaites : outils/nouveautes.js
const NOUVEAUTES = require("./nouveautes")({ C });
const refaites = new Set(NOUVEAUTES.remplace);
// l'atelier mécanique (roues dentées, moulins, vapeur et cuivre) : outils/mecanique.js
const MECANIQUE = require("./mecanique")();
const INGENIEURS = require("./ingenieurs")();
// les récompenses de saison (podium du mois) et de parrainage : outils/prestige.js
const PRESTIGE = require("./prestige")();
// les récompenses des easter eggs du site : outils/secrets.js
const SECRETS = require("./secrets")();
// la saison 4, « Brume & merveilles » : 50 nouveaux cosmétiques (outils/saison4.js)
const SAISON4 = require("./saison4")();
// les cosmétiques refaits en vrais volumes (homme de fer, héros araignée, super guerrier) : outils/refaits.js
const REFAITS = require("./refaits")({ C });
// l'univers des ninjas (masques, coiffures, objets de dos, manteaux) : outils/ninjas.js
const NINJAS = require("./ninjas")();
// les exclusifs de la boutique (bundles payés en euros) et du Club SparnaCraft : outils/boutique.js
const BOUTIQUE = require("./boutique")();
// la collection SparnaCraft : les pièces de prestige (très chères, en jetons) et le Sac du Club : outils/sparnacraft.js
const SPARNA = require("./sparnacraft")();
// les anciennes versions de ce qui a été refait ne sont plus générées
const remplaces = new Set([...REFAITS.remplace, ...NINJAS.remplace]);
const sansRefaits = (liste) => liste.filter((c) => !remplaces.has(c.id));
// « SparnaCraft » (le filtre du vestiaire) : ce qui a été créé pour le serveur de A à Z (les bundles,
// le Club, les grades, la collection de prestige, les ingénieurs au logo) et tout ce qui a un rouage
for (const groupe of [BOUTIQUE, SPARNA, INGENIEURS, MECANIQUE]) for (const c of Object.values(groupe).filter(Array.isArray).flat()) if (c && c.id) c.sparnacraft = true;
for (const c of [...CAPES, ...AILES]) if (c.acces === "donateur") c.sparnacraft = true;
ecrire([...CAPES, ...CULTURE.capes, ...MECANIQUE.capes, ...PRESTIGE.capes, ...SECRETS.capes, ...SAISON4.capes, ...NINJAS.capes, ...BOUTIQUE.capes, ...SPARNA.capes], "cape", "capes", textureCape);
for (const d of ["chapeaux", "masques"]) fs.rmSync(path.join(SORTIE, d), { recursive: true, force: true });
ecrire([...sansRefaits([...CHAPEAUX, ...CULTURE.chapeaux, ...PERSONNAGES.chapeaux, ...NOUVEAUTES.chapeaux, ...MECANIQUE.chapeaux, ...INGENIEURS.chapeaux, ...PRESTIGE.chapeaux, ...SECRETS.chapeaux, ...SAISON4.chapeaux]), ...REFAITS.chapeaux, ...NINJAS.chapeaux, ...BOUTIQUE.chapeaux, ...SPARNA.chapeaux], "chapeau", "chapeaux", textureChapeau);
// un masque se dessine comme un chapeau (calque de la tête), surtout sur le devant
ecrire([...sansRefaits([...CULTURE.masques, ...PERSONNAGES.masques, ...NOUVEAUTES.masques, ...MECANIQUE.masques, ...INGENIEURS.masques, ...SECRETS.masques, ...SAISON4.masques]), ...REFAITS.masques, ...NINJAS.masques, ...SPARNA.masques], "masque", "masques", textureChapeau);
// « ailes » au catalogue, « Sacs à dos » à l'écran : tout ce qui se porte dans le dos
fs.rmSync(path.join(SORTIE, "ailes"), { recursive: true, force: true });
ecrire([...sansRefaits([...AILES, ...CULTURE.ailes.filter((a) => !refaites.has(a.id)), ...NOUVEAUTES.ailes, ...MECANIQUE.ailes, ...INGENIEURS.ailes, ...PRESTIGE.ailes, ...SECRETS.ailes, ...SAISON4.ailes]), ...NINJAS.ailes, ...BOUTIQUE.ailes, ...SPARNA.ailes], "ailes", "ailes", textureDos);
// les identifiants doivent être uniques, tous types confondus
const ids = new Set();
for (const c of catalogue) {
  if (ids.has(c.id)) throw new Error("Identifiant en double : " + c.id);
  ids.add(c.id);
}
// l'économie : la rareté selon le détail, le prix de base, les 8 pièces offertes (outils/economie-cosmetiques.js)
const ECONOMIE = require("./economie-cosmetiques").equilibrer(catalogue, SORTIE);
console.log("Offerts à l'inscription : " + Object.values(ECONOMIE).flatMap((x) => x.offerts).join(", "));
fs.writeFileSync(path.join(SORTIE, "catalogue.json"), JSON.stringify(catalogue, null, 2) + "\n");
const compte = (t) => catalogue.filter((c) => c.type === t).length;
console.log(`${catalogue.length} cosmétiques : ${compte("cape")} capes, ${compte("chapeau")} chapeaux, ${compte("masque")} masques, ${compte("ailes")} ailes`);
