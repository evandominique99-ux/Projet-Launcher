// Les cosmétiques de la boutique (page Soutenir) : ils ne s'achètent qu'en euros, dans un bundle de
// trois pièces (acces « boutique »), ou se portent tant qu'on est membre du Club SparnaCraft
// (acces « club »). Ils ne sortent ni des coffres ni de la loterie, et ne s'achètent pas en jetons.
// Des créations originales : aucun personnage ni marque.
// Repères (comme prestige.js) : tête x -4..3, y 0..7, z -4..3, coque à 1 px (x -5..4, y 0..8,
// z -5..4), visage vers +z ; corps x -4..3, y 0..11, z -2..1 (dos à z ≤ -3). Le centre est entre
// x = -1 et x = 0 : le symétrique de x est -1 - x. vx.boite(x1, y1, z1, x2, y2, z2) : fins exclues.
// Une cape : face(u, v), 10 × 16.
"use strict";

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mel = (a, b, t) => rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * Math.max(0, Math.min(1, t))));
const hache = (u, v, s) => {
  const x = Math.sin(u * 127.1 + v * 311.7 + s * 74.7) * 43758.5453;
  return x - Math.floor(x);
};
/** La distance « carrée » au centre de la tête (4,5 : la coque, 5,5 : juste autour). */
const cheb = (x, z) => Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5));
/** Une distance « carré arrondi » (super-ellipse) : des formes de chapeau moins anguleuses. */
const rond = (x, z, p = 4) => (Math.abs(x + 0.5) ** p + Math.abs(z + 0.5) ** p) ** (1 / p);
/** Un voxel et son symétrique (gauche-droite). */
const sym = (vx, x, y, z, c) => {
  vx.mettre(x, y, z, c);
  vx.mettre(-1 - x, y, z, c);
};

module.exports = () => {
  // ───── Bundle « Corsaire des nuages » ─────
  const corsaire = {
    chapeau: {
      id: "tricorne-nuages", nom: "Tricorne des nuages", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Le chapeau des corsaires du ciel : un tricorne bleu nuit aux bords relevés et galonnés d'or, sa cocarde, et une longue plume blanche qui flotte au vent.",
      forme3d: (vx) => {
        const BLEU = ["#2A3F72", "#1E2E56", "#152140"];
        const OR = ["#FFE08A", "#E8B53A", "#A87A1C"];
        // le triangle du bord, vu de dessus : une pointe devant, deux derrière
        const P = [[0, 7.6], [-7.4, -5], [7.4, -5]];
        const dSeg = (px, pz, [ax, az], [bx, bz]) => {
          const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
          return Math.hypot(px - ax - t * (bx - ax), pz - az - t * (bz - az));
        };
        const dedans = (px, pz) => {
          const s = (a, b) => (b[0] - a[0]) * (pz - a[1]) - (b[1] - a[1]) * (px - a[0]);
          const [a, b, c] = [s(P[0], P[1]), s(P[1], P[2]), s(P[2], P[0])];
          return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0);
        };
        for (let x = -9; x <= 8; x++)
          for (let z = -7; z <= 8; z++) {
            const px = x + 0.5, pz = z + 0.5;
            if (!dedans(px, pz)) continue;
            const bord = Math.min(dSeg(px, pz, P[0], P[1]), dSeg(px, pz, P[1], P[2]), dSeg(px, pz, P[2], P[0]));
            vx.mettre(x, 8, z, BLEU[2]);
            // les bords relevés, plus hauts près des pointes, et leur galon d'or
            if (bord < 1.3 && cheb(x, z) > 4.5) {
              const pointe = Math.min(...P.map(([qx, qz]) => Math.hypot(px - qx, pz - qz)));
              const h = pointe < 2.5 ? 3 : 2;
              for (let y = 9; y < 8 + h; y++) vx.mettre(x, y, z, BLEU[1]);
              vx.mettre(x, 8 + h, z, bord < 0.75 ? OR[1] : OR[2]);
            }
          }
        // la calotte, arrondie, et son ruban d'or
        for (const [y, r] of [[9, 4.6], [10, 4.6], [11, 4.1], [12, 3.2]])
          for (let x = -5; x <= 4; x++)
            for (let z = -5; z <= 4; z++) {
              const d = rond(x, z);
              if (d > r) continue;
              if (y === 9 && d > r - 1) vx.mettre(x, y, z, OR[1]);
              else vx.mettre(x, y, z, y === 12 ? BLEU[0] : d > r - 1 && x + z > 0 ? BLEU[0] : BLEU[1]);
            }
        // la cocarde, devant à gauche : un disque bleu et blanc au cœur d'or
        for (const [x, y, c] of [[-4, 10, "#FFFFFF"], [-3, 10, "#FFFFFF"], [-4, 11, "#FFFFFF"], [-3, 11, "#3C78D8"], [-4, 9, "#3C78D8"], [-3, 9, "#FFFFFF"], [-2, 10, "#3C78D8"], [-5, 10, "#3C78D8"]])
          vx.mettre(x, y, 4, c);
        vx.mettre(-3, 10, 5, OR[0]);
        // la plume : elle part de la cocarde, monte et retombe vers l'arrière
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          const x = -5 - Math.round(t * 2);
          const y = 11 + Math.round(Math.sin(t * Math.PI) * 4);
          const z = 4 - Math.round(t * 10);
          vx.mettre(x, y, z, "#C8D0DC"); // la tige
          vx.mettre(x, y + 1, z, k % 4 === 3 ? "#DDE6F2" : "#FFFFFF");
          if (k > 1 && k < 11) vx.mettre(x - 1, y + 1, z, "#F2F6FC"), vx.mettre(x, y + 2, z, k % 3 ? "#FFFFFF" : "#E6EEF8");
        }
      },
    },
    cape: {
      id: "cape-corsaire", nom: "Voile du corsaire", rarete: "epique", acces: "boutique", categorie: "Boutique",
      description: "Une cape taillée dans une voile de dirigeable : le bleu du ciel au crépuscule, la rose des vents brodée d'or et les nuages qui défilent.",
      face: (u, v) => {
        if (u === 0 || u === 9 || v === 0 || v === 15) return rgb("#E8B53A");
        const dx = u - 4.5, dy = v - 6.5, d = Math.hypot(dx, dy);
        if ((Math.abs(dx) < 0.6 && Math.abs(dy) < 3.2) || (Math.abs(dy) < 0.6 && Math.abs(dx) < 3.2)) return rgb("#FFE08A");
        if (Math.abs(d - 2.2) < 0.45) return rgb("#E8B53A");
        if (v >= 11 && hache(u, v, 3) > 0.55) return rgb("#E9EEF7");
        return mel("#3C5FA8", "#121C3A", v / 15);
      },
    },
    ailes: {
      id: "coffre-corsaire", nom: "Coffre au trésor du corsaire", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Un coffre au trésor porté comme un sac : bois cerclé de fer, serrure d'or, couvercle entrouvert d'où débordent les pièces. Sur le côté, une longue-vue de laiton et une carte roulée.",
      forme3d: (vx) => {
        const BOIS = ["#9A6232", "#7A4A22", "#5A3418"];
        const FER = ["#5E6470", "#3E434C"];
        const OR = ["#FFF1A8", "#FFD54A", "#E0A21A", "#A87A1C"];
        // les bretelles, par-dessus les épaules jusqu'au torse
        for (const x of [-3, 2]) {
          for (let z = -2; z <= 1; z++) vx.mettre(x, 12, z, "#4A2E18");
          for (let y = 7; y <= 11; y++) vx.mettre(x, y, 2, "#4A2E18");
          vx.mettre(x, 8, 2, OR[2]); // la boucle
        }
        // la caisse : 8 × 7 × 4, des planches et des cercles de fer
        vx.boite(-4, 3, -7, 4, 10, -2, (x, y, z) => {
          if (x === -4 || x === 3 || y === 3) return FER[1];
          if (y === 6) return FER[0];
          return (x + 4) % 3 === 0 ? BOIS[2] : (y + z) % 4 === 0 ? BOIS[0] : BOIS[1];
        });
        // les rivets d'or aux coins
        for (const [x, y] of [[-4, 4], [3, 4], [-4, 9], [3, 9], [-4, 6], [3, 6]]) vx.mettre(x, y, -8, OR[2]);
        // la serrure, sur la face qui regarde derrière le joueur
        vx.boite(-1, 5, -8, 1, 8, -7, OR[1]);
        vx.mettre(-1, 6, -9, OR[3]), vx.mettre(0, 6, -9, OR[3]);
        // le couvercle bombé, un peu soulevé
        vx.boite(-4, 10, -7, 4, 11, -2, (x) => (x === -4 || x === 3 ? FER[1] : BOIS[0]));
        vx.boite(-4, 11, -6, 4, 12, -3, (x) => (x === -4 || x === 3 ? FER[1] : BOIS[1]));
        vx.boite(-3, 12, -6, 3, 13, -4, BOIS[0]);
        // les pièces qui débordent et coulent sur le devant du coffre
        for (const [x, y, z] of [[-3, 11, -7], [-1, 11, -7], [1, 11, -7], [2, 11, -7], [0, 11, -8], [-2, 10, -8], [1, 10, -8], [2, 9, -8], [-3, 9, -8], [0, 12, -7], [-2, 12, -7]])
          vx.mettre(x, y, z, (x + y) % 2 ? OR[1] : OR[0]);
        vx.mettre(-1, 12, -8, "#E0193A"); // un rubis
        // la longue-vue de laiton, sanglée sur le côté droit
        for (let y = 2; y <= 12; y++) {
          const c = y === 2 || y === 12 ? OR[3] : y % 3 === 0 ? OR[3] : y > 8 ? OR[1] : OR[2];
          vx.mettre(4, y, -5, c);
          if (y >= 6) vx.mettre(4, y, -6, c);
        }
        vx.mettre(4, 1, -5, "#9FD8FF"); // la lentille
        // la carte roulée, sur le côté gauche, et son ruban rouge
        for (let y = 4; y <= 10; y++) vx.mettre(-5, y, -5, y === 7 ? "#C0392B" : y % 2 ? "#F2E2B8" : "#E0CC98"), vx.mettre(-5, y, -4, "#E8D6A8");
      },
    },
  };

  // ───── Bundle « Forge de braise » ─────
  const forge = {
    chapeau: {
      id: "casque-forgeron", nom: "Casque du forgeron de braise", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Le casque bombé du maître forgeron : fer noirci, bandeau de laiton riveté, lunettes de forge relevées sur le front qui rougeoient encore, et des braises qui s'en échappent.",
      forme3d: (vx) => {
        const FER = ["#7A7F8A", "#5C6069", "#44474F", "#2E3036"];
        const LAITON = ["#FFE08A", "#E0A93A", "#9C6A1A"];
        // le dôme : des couches de plus en plus étroites, plus claires vers le haut et l'avant
        for (const [y, r] of [[8, 5.5], [9, 5.5], [10, 5.1], [11, 4.4], [12, 3.4], [13, 2.1]])
          for (let x = -6; x <= 5; x++)
            for (let z = -6; z <= 5; z++) {
              const d = rond(x, z);
              if (d > r) continue;
              const lumiere = (z + 0.5) * 0.12 - (x + 0.5) * 0.06 + (y - 8) * 0.18;
              const suie = hache(x, z, y) > 0.86;
              vx.mettre(x, y, z, suie ? FER[3] : lumiere > 0.9 ? FER[0] : lumiere > 0.35 ? FER[1] : FER[2]);
            }
        // la crête au milieu du dôme, d'avant en arrière
        for (let z = -4; z <= 3; z++) vx.mettre(-1, 13 + (Math.abs(z + 0.5) < 2 ? 1 : 0), z, FER[1]), vx.mettre(0, 13 + (Math.abs(z + 0.5) < 2 ? 1 : 0), z, FER[1]);
        // le bandeau de laiton, autour de la tête, et ses rivets rouges de chaleur
        for (let x = -6; x <= 5; x++)
          for (let z = -6; z <= 5; z++) {
            const d = rond(x, z);
            if (d > 5.5 || d < 4.6) continue;
            vx.mettre(x, 7, z, LAITON[1]);
            vx.mettre(x, 6, z, LAITON[2]);
            if ((x + z) % 3 === 0) vx.mettre(x, 7, z, "#FF6A1A");
          }
        // les lunettes de forge relevées sur le front : la sangle et deux verres ronds qui brillent
        for (let x = -5; x <= 4; x++) vx.mettre(x, 10, 5, "#3A2A20");
        for (const cx of [-3, 2]) {
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]])
            vx.mettre(cx + dx, 10 + dy, 6, Math.abs(dx) + Math.abs(dy) === 2 ? "#2E3036" : LAITON[1]);
          vx.mettre(cx, 10, 6, "#FF6A1A");
          vx.mettre(cx, 10, 7, "#FFB020");
          vx.mettre(cx - 1, 11, 7, "#FFF0B0"); // le reflet
        }
        vx.mettre(-1, 10, 6, LAITON[2]), vx.mettre(0, 10, 6, LAITON[2]);
        // les braises qui s'envolent
        for (const [x, y, z, c] of [[-3, 15, 1, "#FF6A1A"], [2, 16, -1, "#FFB020"], [0, 17, 2, "#FFD050"], [-5, 15, -2, "#FF3A0A"], [4, 14, 2, "#FF8A1A"], [-1, 18, -1, "#FFB020"]]) vx.mettre(x, y, z, c);
      },
    },
    cape: {
      id: "cape-braise", nom: "Cape de braise", rarete: "epique", acces: "boutique", categorie: "Boutique",
      description: "Une cape de cuir sombre où rougeoient les braises de la forge : plus on descend, plus elles brillent.",
      face: (u, v) => {
        const n = hache(u, v, 7);
        if (u === 0 || u === 9) return rgb("#5A2A10");
        // l'enclume au milieu
        if (v >= 4 && v <= 7 && ((v === 4 && u >= 2 && u <= 7) || (v === 5 && u >= 3 && u <= 6) || (v >= 6 && u >= 4 && u <= 5))) return rgb("#9AA0AA");
        if (n > 1.05 - v / 22) return v > 11 ? rgb("#FFD050") : rgb("#FF6A1A");
        return mel("#241612", "#5A1E08", v / 15);
      },
    },
    ailes: {
      id: "marteau-braise", nom: "Marteau de la forge", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Le grand marteau du forgeron porté dans le dos, la tête encore rouge de la dernière frappe.",
      forme3d: (vx) => {
        // le manche, en diagonale, avec sa poignée de cuir et ses anneaux de fer
        vx.trait(3, 2.5, -1.5, 12, -4, -3, 0.75, (t) => (t < 0.32 ? (Math.round(t * 30) % 2 ? "#3A2A20" : "#5A3A28") : Math.round(t * 20) % 6 === 0 ? "#5C6069" : "#8A5A2E"));
        // la tête : un gros bloc de fer cerclé, une face rougie de chaleur, une panne de l'autre côté
        vx.boite(-6, 11, -6, 2, 16, -3, (x, y, z) => {
          if (x === -6) return y === 13 || z === -5 ? "#FFD050" : "#FF6A1A";
          if (x === -5) return "#E0481A";
          if (x === -2 || x === -1) return "#9C6A1A";
          if (y === 15) return "#7A7F8A";
          return (x + y + z) % 4 === 0 ? "#3A3D45" : "#4E525C";
        });
        vx.boite(2, 12, -5, 5, 15, -4, (x) => (x === 4 ? "#2E3036" : "#44474F"));
        for (const [x, y, z] of [[-8, 14, -4], [-9, 12, -5], [-8, 16, -5]]) vx.mettre(x, y, z, "#FFB020");
        // la sangle qui le tient
        for (let y = 2; y <= 11; y++) vx.mettre(-3 + Math.round((y - 2) * 0.6), y, -3, "#4A2E18");
      },
    },
  };

  // ───── Bundle « Lanterne des brumes » ─────
  const brumes = {
    chapeau: {
      id: "chapeau-veilleur", nom: "Chapeau du veilleur des brumes", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Le grand chapeau du veilleur, violet nuit, à large bord tombant, ruban mauve et boucle d'or. Un monocle doré sur l'œil, relié au bord par sa chaînette, et une petite lanterne qui éclaire la brume.",
      forme3d: (vx) => {
        const VIOLET = ["#4A3278", "#3A2560", "#2A1A48", "#1E1236"];
        const OR = ["#FFE59A", "#E0B040", "#9C7420"];
        // le bord : large, et qui retombe un peu sur les côtés
        for (let x = -9; x <= 8; x++)
          for (let z = -9; z <= 8; z++) {
            const d = Math.hypot(x + 0.5, z + 0.5);
            if (d > 7.8) continue;
            const y = d > 6.6 && Math.abs(z + 0.5) < 4 ? 7 : 8;
            vx.mettre(x, y, z, d > 6.6 ? VIOLET[1] : VIOLET[2]);
          }
        // la calotte : haute, un peu cabossée en haut
        for (const [y, r] of [[9, 4.6], [10, 4.4], [11, 4.2], [12, 4.0], [13, 3.6], [14, 2.8]])
          for (let x = -5; x <= 4; x++)
            for (let z = -5; z <= 4; z++) {
              const d = rond(x, z, 3);
              if (d > r) continue;
              if (y === 14 && Math.abs(x + 0.5) < 1) continue; // le pli du dessus
              vx.mettre(x, y, z, d > r - 1 && x + z > 0 ? VIOLET[0] : VIOLET[1]);
            }
        // le ruban et sa boucle
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            const d = rond(x, z, 3);
            if (d <= 4.6 && d > 3.6) vx.mettre(x, 9, z, "#9C7AE0"), vx.mettre(x, 10, z, "#7E5CC8");
          }
        vx.boite(-2, 9, 5, 2, 11, 6, OR[1]);
        vx.boite(-1, 9, 5, 1, 11, 6, "#7E5CC8");
        // une plume de brume grise dans le ruban, à gauche
        for (let k = 0; k <= 5; k++) vx.mettre(-5 - Math.floor(k / 3), 10 + k, -1 - Math.floor(k / 2), k % 2 ? "#D8D4EA" : "#B8B2D4");
        // le monocle sur l'œil droit : un anneau d'or, le verre bleuté, son reflet
        for (const [x, y] of [[1, 2], [2, 2], [3, 2], [0, 3], [4, 3], [0, 4], [4, 4], [1, 5], [2, 5], [3, 5]]) vx.mettre(x, y, 5, OR[1]);
        for (const [x, y] of [[1, 3], [2, 3], [3, 3], [1, 4], [2, 4], [3, 4]]) vx.mettre(x, y, 5, x === 1 && y === 4 ? "#FFFFFF" : "#BFE4FF");
        // la chaînette du monocle, jusqu'au bord du chapeau
        for (const [x, y, z] of [[5, 4, 5], [5, 5, 4], [6, 6, 4], [6, 7, 3]]) vx.mettre(x, y, z, (x + y) % 2 ? OR[0] : OR[2]);
        // la lanterne qui pend au bord, côté gauche
        vx.mettre(-7, 6, 3, OR[2]);
        vx.boite(-8, 3, 3, -6, 6, 5, (x, y) => (y === 5 || y === 3 ? OR[2] : "#FFE59A"));
        vx.mettre(-7, 4, 5, "#FFB84A"), vx.mettre(-8, 4, 5, "#FFF2C0");
        vx.mettre(-7, 2, 4, OR[2]);
      },
    },
    cape: {
      id: "cape-brumes", nom: "Cape des brumes", rarete: "epique", acces: "boutique", categorie: "Boutique",
      description: "Une cape couleur de brume du soir, mauve et argent, où flottent de petites lueurs comme des lucioles.",
      face: (u, v) => {
        const vague = Math.sin(u * 0.9 + v * 0.55) * 0.5 + 0.5;
        if (hache(u, v, 11) > 0.93) return rgb("#FFE59A");
        if (u === 0 || u === 9) return rgb("#9C7AE0");
        return mel("#6E5AA8", "#C8C4E6", vague * (1 - v / 20));
      },
    },
    ailes: {
      id: "lanterne-brumes", nom: "Sac du veilleur et sa lanterne", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Le sac de voyage du veilleur : toile mauve, poches de cuir, couverture roulée sur le dessus. Accrochée sur le côté, une grosse lanterne de laiton dont la flamme ne s'éteint jamais, et ses lucioles.",
      forme3d: (vx) => {
        const TOILE = ["#8A7AB8", "#6E5E9E", "#54467E"];
        const CUIR = ["#7A4A2A", "#5A341C"];
        const OR = ["#FFE59A", "#E0B040", "#9C7420"];
        // les bretelles
        for (const x of [-3, 2]) {
          for (let z = -2; z <= 1; z++) vx.mettre(x, 12, z, CUIR[1]);
          for (let y = 7; y <= 11; y++) vx.mettre(x, y, 2, CUIR[1]);
        }
        // le sac : arrondi, plus large en bas
        for (let y = 2; y <= 10; y++) {
          const demi = y <= 3 || y >= 10 ? 3 : 4;
          for (let x = -demi; x < demi; x++)
            for (let z = -6; z <= -3; z++) {
              if (z === -6 && (x === -demi || x === demi - 1)) continue; // les coins arrondis
              vx.mettre(x, y, z, z === -6 ? ((x + y) % 5 === 0 ? TOILE[0] : TOILE[1]) : TOILE[2]);
            }
        }
        // la grande poche de cuir et son rabat
        vx.boite(-3, 3, -7, 3, 7, -6, CUIR[0]);
        vx.boite(-3, 7, -7, 3, 8, -6, CUIR[1]);
        vx.mettre(-1, 6, -8, OR[1]), vx.mettre(0, 6, -8, OR[1]);
        // les sangles du sac
        for (let y = 2; y <= 10; y++) vx.mettre(-3, y, -7, CUIR[1]), vx.mettre(2, y, -7, CUIR[1]);
        // la couverture roulée, sur le dessus, et ses liens
        for (let x = -5; x <= 4; x++)
          for (const [y, z] of [[11, -4], [11, -5], [12, -4], [12, -5], [11, -6], [12, -6], [13, -5]])
            vx.mettre(x, y, z, x === -4 || x === 3 ? CUIR[1] : (x + y + z) % 2 ? "#C9B8E8" : "#B2A0D8");
        // la lanterne, accrochée au côté droit : armature d'or, verre, flamme
        vx.mettre(5, 11, -4, OR[2]), vx.mettre(5, 10, -4, OR[2]);
        vx.boite(5, 5, -6, 8, 10, -3, (x, y, z) => {
          const bord = (x === 5 || x === 7) && (z === -6 || z === -4);
          if (y === 9 || y === 5) return OR[1];
          return bord ? OR[2] : "#FFE59A";
        });
        vx.boite(6, 6, -5, 7, 8, -4, "#FF9A2A");
        vx.mettre(6, 8, -5, "#FFF2C0");
        vx.boite(5, 10, -6, 8, 11, -3, OR[2]);
        vx.mettre(6, 11, -5, OR[1]);
        // les lucioles autour de la lanterne
        for (const [x, y, z] of [[9, 9, -3], [8, 12, -6], [9, 6, -7], [7, 4, -2]]) vx.mettre(x, y, z, "#FFF7B0");
      },
    },
  };

  // ───── Bundle « Givre éternel » ─────
  const givre = {
    chapeau: {
      id: "diademe-givre", nom: "Couronne de givre éternel", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Une couronne taillée dans la glace : un bandeau de givre, des pics de cristal de plus en plus hauts vers l'avant, un grand saphir sur le front et des éclats de neige qui flottent autour.",
      forme3d: (vx) => {
        const GLACE = ["#FFFFFF", "#DFF6FF", "#A8DEFF", "#6FBFF0", "#3F8FD0"];
        // le bandeau : deux rangs de givre autour de la tête
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            if (cheb(x, z) !== 4.5) continue;
            vx.mettre(x, 7, z, (x + z) % 2 ? GLACE[3] : GLACE[2]);
            vx.mettre(x, 8, z, GLACE[1]);
          }
        // un pic de cristal : 2 voxels de large à la base, 1 au sommet, du bleu profond au blanc
        const pic = (x, z, h, dx, dz) => {
          for (let k = 0; k < h; k++) {
            const t = k / Math.max(1, h - 1);
            const c = t > 0.8 ? GLACE[0] : t > 0.5 ? GLACE[1] : t > 0.2 ? GLACE[2] : GLACE[3];
            vx.mettre(x, 9 + k, z, c);
            if (k < h - 2) vx.mettre(x + dx, 9 + k, z + dz, k === 0 ? GLACE[4] : GLACE[3]);
          }
        };
        // devant : un grand pic au milieu, puis de plus en plus bas vers les côtés
        const devant = [2, 3, 2, 4, 6, 6, 4, 2, 3, 2];
        for (let x = -5; x <= 4; x++) if (x !== -1 && x !== 0) pic(x, 4, devant[x + 5], x < 0 ? 1 : -1, 0);
        pic(-1, 4, 7, 0, 0), pic(0, 4, 7, 0, 0);
        // les côtés et l'arrière : des pics plus petits, en alternance
        const cote = [3, 2, 4, 2, 2, 4, 2, 3];
        for (let z = -4; z <= 3; z++) pic(-5, z, cote[z + 4], 0, 0), pic(4, z, cote[z + 4], 0, 0);
        const arriere = [2, 3, 2, 3, 4, 4, 3, 2, 3, 2];
        for (let x = -5; x <= 4; x++) pic(x, -5, arriere[x + 5], 0, 0);
        // le saphir du front, serti de givre, et deux petites pierres
        vx.boite(-1, 9, 5, 1, 11, 6, "#2A6BFF");
        vx.mettre(-1, 10, 5, "#8FC4FF");
        for (const [x, y] of [[-2, 9], [1, 9], [-2, 10], [1, 10], [-1, 11], [0, 11], [-1, 8], [0, 8]]) vx.mettre(x, y, 5, GLACE[1]);
        sym(vx, -4, 9, 5, "#7FC0FF");
        // des éclats de neige qui flottent autour
        for (const [x, y, z] of [[-7, 12, 2], [6, 14, -1], [-6, 15, -4], [5, 11, 4], [1, 17, -2], [-3, 16, 3]]) vx.mettre(x, y, z, GLACE[0]);
      },
    },
    cape: {
      id: "cape-givre", nom: "Cape de givre éternel", rarete: "epique", acces: "boutique", categorie: "Boutique",
      description: "Une cape bleu glacier couverte de flocons, qui scintille comme un lac gelé au petit matin.",
      face: (u, v) => {
        const flocon = (cx, cy) => (u === cx && Math.abs(v - cy) <= 1) || (v === cy && Math.abs(u - cx) <= 1);
        if (flocon(2, 3) || flocon(7, 6) || flocon(3, 10) || flocon(6, 13)) return rgb("#FFFFFF");
        if (u === 0 || u === 9 || v === 0) return rgb("#E6F6FF");
        if (hache(u, v, 5) > 0.9) return rgb("#CFEFFF");
        return mel("#7FC8F0", "#1E5A8C", v / 15);
      },
    },
    ailes: {
      id: "ailes-cristal", nom: "Ailes de cristal", rarete: "legendaire", acces: "boutique", categorie: "Boutique",
      description: "Des ailes taillées dans le cristal de glace, facette par facette. Elles laissent passer la lumière.",
      forme3d: (vx) => {
        // deux ailes qui s'écartent du dos et montent vers l'extérieur, taillées en facettes
        for (const sens of [-1, 1])
          for (let k = 0; k <= 12; k++) {
            const haut = 12 + Math.floor(k * 0.45), bas = 8 - Math.floor(k * 0.15) + Math.floor(Math.max(0, k - 6) * 0.9);
            const z = -4 - Math.floor(k / 5);
            for (let y = bas; y <= haut; y++) {
              const x = sens > 0 ? k : -1 - k;
              const facette = Math.floor((y - k * 0.6) / 2.5) % 3;
              vx.mettre(x, y, z, y === haut ? "#FFFFFF" : facette === 0 ? "#8FD3FF" : facette === 1 ? "#CFEFFF" : "#E6F7FF");
            }
            // les longues plumes de cristal du bas, en pointe
            if (k >= 4 && k % 2 === 0) for (let y = bas - 3; y < bas; y++) vx.mettre(sens > 0 ? k : -1 - k, y, z, y === bas - 3 ? "#FFFFFF" : "#A8DEFF");
          }
        // l'attache : un cristal bleu au milieu du dos
        vx.boite(-1, 9, -5, 1, 12, -3, "#2A6BFF");
        vx.mettre(-1, 11, -6, "#8FC4FF"), vx.mettre(0, 10, -6, "#4F8FFF");
      },
    },
  };

  // ───── Le Club SparnaCraft : portés tant qu'on est membre ─────
  const club = {
    cape: {
      id: "cape-club", nom: "Cape du Club SparnaCraft", rarete: "mythique", acces: "club", categorie: "Club",
      description: "La cape des membres du Club : un ciel bleu SparnaCraft qui fonce vers le bas, l'engrenage d'or brodé en grand et son étoile blanche au cœur, une bande bleu glacier et une frange d'or. Elle se porte tant qu'on est membre.",
      face: (u, v) => {
        const pal = { O: "#FFE38A", o: "#F2C14E", d: "#B07A12", B: "#2A6BFF", s: "#8FB2FF", b: "#1A44B8", n: "#0F2A78", N: "#0A1A4A", W: "#FFFFFF", c: "#7FE3FF" };
        const dessin = [
          "oOoOoOoOoO",
          "dBBsBBBBBd",
          "dBBBBBBsBd",
          "dbbObbObbd",
          "dbOooooObd",
          "dOooWWooOd",
          "dboWWWWobd",
          "dnooWWoond",
          "dOoWooWoOd",
          "dnOooooOnd",
          "dnnOnnOnnd",
          "dNNNNNNNNd",
          "dNccccccNd",
          "dNNNNNNNNd",
          "OOOOOOOOOO",
          "OdOdOdOdOd",
        ];
        return rgb(pal[dessin[v][u]]);
      },
    },
  };

  const lots = [corsaire, forge, brumes, givre, club];
  return {
    chapeaux: lots.map((l) => l.chapeau).filter(Boolean), // le chapeau du Club (son drone) est dans sparnacraft.js
    masques: [],
    ailes: lots.map((l) => l.ailes).filter(Boolean),
    capes: lots.map((l) => l.cape),
  };
};
