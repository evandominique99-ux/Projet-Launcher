// Saison 4 « Brume & merveilles » : 50 nouveaux cosmétiques, tous des idées originales (aucun nom de
// marque, de jeu ni de personnage). Tout est décrit en 3D (forme3d), comme mecanique.js : le
// générateur en déduit le dessin du skin pour le jeu sans mod et le modèle 3D.
// Repères : tête x -4..3 (coque du calque : x -5..4, z -5..4, dessus y = 8), visage vers +z, yeux à
// y = 3..4 ; corps x -4..3, y 0..11, z -2..1, dos à z ≤ -3. Une cape : face(u, v), 10 × 16.
"use strict";

const { tube } = require("./armes");

/** La coque autour de la tête : le dessus (y = 8) et les côtés de y = bas à 7. */
function calotte(vx, c, bas = 6, sansDevant = false) {
  const col = (x, y, z) => (typeof c === "function" ? c(x, y, z) : c);
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, 8, z, col(x, 8, z));
  for (let y = bas; y <= 7; y++) {
    for (let x = -5; x <= 4; x++) {
      vx.mettre(x, y, -5, col(x, y, -5));
      if (!sansDevant) vx.mettre(x, y, 4, col(x, y, 4));
    }
    for (let z = -5; z <= 4; z++) vx.mettre(-5, y, z, col(-5, y, z)), vx.mettre(4, y, z, col(4, y, z));
  }
}
/** Un ellipsoïde plein (ey : son étirement en hauteur). */
function plein(vx, [cx, cy, cz], r, ey, c) {
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
    for (let y = Math.floor(cy - r * ey); y <= Math.ceil(cy + r * ey); y++)
      for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++)
        if (Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) / ey, z + 0.5 - cz) <= r) vx.mettre(x, y, z, typeof c === "function" ? c(x, y, z) : c);
}
/** Une forme plate dans le plan (x, y) du dos, de z0 vers l'arrière sur `ep` couches. */
function plaque(vx, z0, ep, x1, x2, y1, y2, c) {
  for (let x = x1; x <= x2; x++)
    for (let y = y1; y <= y2; y++) {
      const col = c(x, y);
      if (col) for (let k = 0; k < ep; k++) vx.mettre(x, y, z0 - k, col);
    }
}
/** Le bandeau qui tient des oreilles ou des antennes sur la tête. */
function bandeau(vx, c) {
  for (let x = -5; x <= 4; x++) vx.mettre(x, 8, -1, c), vx.mettre(x, 8, 0, c);
  for (let y = 5; y <= 7; y++) vx.mettre(-5, y, -1, c), vx.mettre(4, y, -1, c);
}
/** Les ailes : le même motif des deux côtés du dos. forme(k, y) → couleur, k = distance au dos (1..n). */
function ailes(vx, n, y1, y2, forme, ep = 1) {
  for (const sens of [-1, 1])
    for (let k = 1; k <= n; k++)
      for (let y = y1; y <= y2; y++) {
        const c = forme(k, y);
        if (!c) continue;
        const x = sens > 0 ? k - 1 : -k;
        for (let e = 0; e < ep; e++) vx.mettre(x + (sens > 0 ? 4 : -4), y, -3 - e, c);
      }
}
const melange = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

module.exports = () => {
  // ═══════════════════════════════ CHAPEAUX ═══════════════════════════════
  const chapeaux = [
    {
      id: "meduse-lumineuse", nom: "Méduse lumineuse", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Une méduse rose et violette posée sur la tête comme un chapeau, qui luit doucement, ses longs filaments ondulant dans ton dos.",
      forme3d: (vx) => {
        // l'ombrelle : un dôme translucide tacheté de points lumineux
        for (let x = -7; x <= 6; x++)
          for (let z = -7; z <= 6; z++)
            for (let y = 8; y <= 13; y++) {
              const d = Math.hypot(x + 0.5, (y - 7.5) * 1.25, z + 0.5);
              if (d > 6.6 || d < 5.2) continue;
              vx.mettre(x, y, z, (x * 3 + z * 5 + y) % 7 === 0 ? "#FFE1F5" : y > 11 ? "#C77DFF" : "#F48FD8");
            }
        // le bord ourlé, plus clair
        vx.rond(7, 6.6, "#FFC1EC", 1, 0, 0, 5.6);
        // les filaments : sur les côtés et dans le dos (le visage reste dégagé)
        for (let i = 0; i < 14; i++) {
          const a = Math.PI * 0.15 + (i / 13) * Math.PI * 1.7;
          const x0 = Math.cos(a) * 5.8 - 0.5, z0 = -Math.abs(Math.sin(a)) * 5.8 - 0.5;
          if (z0 > 3) continue;
          for (let y = 6; y >= 1 - (i % 3); y--) vx.mettre(Math.round(x0 + Math.sin(y * 1.3 + i) * 0.6), y, Math.round(z0), y % 2 ? "#E0AAFF" : "#FF9BE0");
        }
      },
    },
    {
      id: "nuage-orage", nom: "Nuage d'orage personnel", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Un petit nuage gris qui te suit partout, avec son éclair jaune qui crépite juste au-dessus de ta tête. Pour les jours où rien ne va.",
      forme3d: (vx) => {
        const gris = (x, y) => (y > 14 ? "#B0BEC5" : (x + y) % 3 ? "#78909C" : "#90A4AE");
        for (const [x, y, z, r] of [[-0.5, 13.5, -0.5, 3.4], [-4, 12.5, 0, 2.6], [3, 12.5, -1, 2.8], [0.5, 12, 2.5, 2.4], [-1.5, 12, -3.5, 2.6]]) plein(vx, [x, y, z], r, 0.8, (a, b) => gris(a, b));
        // l'éclair qui descend vers la tête
        for (const [x, y] of [[1, 10], [0, 10], [0, 9], [-1, 9], [0, 8.9]]) vx.mettre(x, Math.floor(y), 1, "#FFEB3B");
        vx.mettre(-1, 9, 2, "#FFF59D");
        vx.mettre(1, 10, 2, "#FFF59D");
      },
    },
    {
      id: "anneau-planete", nom: "Planète en orbite", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Une petite planète orange à anneaux qui flotte au-dessus de ta tête, avec sa lune qui fait le tour. Le système solaire, en format de poche.",
      forme3d: (vx) => {
        // la planète, à bandes
        plein(vx, [-0.5, 12.8, -0.5], 3.1, 1, (x, y) => ["#FFB74D", "#FF8A65", "#FFCC80", "#E57373"][((y % 4) + 4) % 4]);
        // l'anneau, un peu en biais
        for (let x = -8; x <= 7; x++)
          for (let z = -8; z <= 7; z++) {
            const d = Math.hypot(x + 0.5, z + 0.5);
            if (d < 4.6 || d > 7) continue;
            vx.mettre(x, 12 + Math.round((x + 0.5) * 0.18), z, d > 6.1 ? "#FFF3E0" : "#D7CCC8");
          }
        // la petite lune
        plein(vx, [5.5, 15.5, 3.5], 1.1, 1, "#ECEFF1");
      },
    },
    {
      id: "bonnet-pompon-lune", nom: "Bonnet de la lune", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un bonnet tricoté bleu nuit, son revers clair, un croissant de lune brodé devant et un gros pompon blanc tout doux.",
      forme3d: (vx) => {
        const maille = (x, y, z) => ((x + z + y) % 2 ? "#1A237E" : "#283593");
        calotte(vx, (x, y, z) => (y <= 6 ? ((x + z) % 2 ? "#9FA8DA" : "#C5CAE9") : maille(x, y, z)), 5);
        for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) vx.mettre(x, 9, z, maille(x, 9, z));
        plein(vx, [-0.5, 11.2, -0.5], 2.1, 1, (x, y, z) => ((x + y + z) % 3 ? "#FFFFFF" : "#ECEFF1"));
        // le croissant brodé, sur le devant
        for (const [x, y] of [[-1, 7], [-2, 7], [-2, 8], [-1, 8], [0, 8]]) vx.mettre(x, y, 5, "#FFE082");
      },
    },
    {
      id: "oreilles-lapin", nom: "Oreilles de lapin", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un bandeau et deux grandes oreilles de lapin blanches à l'intérieur rose, dont une qui se plie au bout. Trop mignon pour être sérieux.",
      forme3d: (vx) => {
        bandeau(vx, "#F8BBD0");
        for (const [x0, plie] of [[-4, false], [1, true]])
          for (let y = 9; y <= 17; y++) {
            const dx = plie && y >= 15 ? y - 14 : 0;
            for (let x = x0; x <= x0 + 2; x++) {
              vx.mettre(x + dx, y - (plie && y >= 15 ? y - 14 : 0) * 0, -1, "#FFFFFF");
              vx.mettre(x + dx, y, 0, x === x0 + 1 && y > 9 && y < 17 ? "#F48FB1" : "#FAFAFA");
            }
          }
      },
    },
    {
      id: "oreilles-renard", nom: "Oreilles de renard", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Deux grandes oreilles de renard pointues, un peu penchées vers l'extérieur : rousses dehors, creusées et doublées de fourrure crème dedans, le bout noir. On entend tout, même les secrets.",
      forme3d: (vx) => {
        const ROUX = ["#F59A45", "#E8731A", "#C85A10"];
        const CREME = ["#FFF6E8", "#F7DDBA"];
        const NOIR = "#2B211D";
        // chaque oreille : un triangle plein, de la base posée sur la tête (y = 8) à la pointe (y = 14) ;
        // largeur et épaisseur de chaque rangée
        const RANGS = [[4, 3], [4, 3], [3, 2], [3, 2], [2, 2], [2, 1], [1, 1]];
        for (const sens of [-1, 1])
          RANGS.forEach(([l, p], i) => {
            const y = 8 + i;
            // le bord extérieur suit le bord de la tête, et s'écarte d'un pixel vers la pointe
            const bordExt = (sens < 0 ? -5 : 4) + sens * Math.floor(i / 4);
            for (let k = 0; k < l; k++) {
              const x = bordExt - sens * k;
              const exterieur = k === 0 && l > 1;
              for (let dz = 0; dz < p; dz++) {
                const z = -1 + dz;
                const devant = dz === p - 1;
                let c;
                if (i >= 5 || (i === 4 && exterieur)) c = NOIR; // le bout noir
                else if (devant && !exterieur) c = i === 0 ? CREME[0] : i <= 2 ? CREME[1] : ROUX[0]; // la fourrure du dedans
                else c = exterieur ? ROUX[2] : dz === 0 ? ROUX[1] : ROUX[0];
                vx.mettre(x, y, z, c);
              }
            }
          });
        // une touffe de fourrure blanche au pied de chaque oreille, devant
        for (const x of [-4, -3, 2, 3]) vx.mettre(x, 8, 2, CREME[0]);
      },
    },
    {
      id: "casque-chantier", nom: "Casque de chantier", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Le casque jaune du chef de chantier, sa nervure sur le dessus et sa lampe frontale allumée. Le travail en sécurité, même dans les mines.",
      forme3d: (vx) => {
        calotte(vx, (x, y, z) => ((x + z) % 5 ? "#FDD835" : "#FBC02D"), 6);
        for (let z = -5; z <= 4; z++) vx.mettre(-1, 9, z, "#F9A825"), vx.mettre(0, 9, z, "#F9A825");
        // la visière tout autour, plus large devant
        for (let x = -6; x <= 5; x++) for (let z = -6; z <= 6; z++) if (x === -6 || x === 5 || z === -6 || z >= 5) vx.mettre(x, 6, z, "#F9A825");
        // la lampe
        vx.boite(-2, 7, 5, 2, 9, 6, "#424242");
        vx.boite(-1, 7, 6, 1, 9, 7, "#FFFDE7");
      },
    },
    {
      id: "bonnet-lutin", nom: "Bonnet de lutin", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Le long bonnet vert des lutins de l'atelier, son revers rouge et blanc, et sa clochette dorée au bout de la pointe qui retombe dans le dos.",
      forme3d: (vx) => {
        calotte(vx, (x, y) => (y === 6 ? (x % 2 ? "#E53935" : "#FFFFFF") : "#2E7D32"), 6);
        // la pointe : des couches de plus en plus petites, qui partent vers l'arrière
        for (let i = 0; i < 7; i++) {
          const r = 4.4 - i * 0.6;
          vx.rond(9 + i, Math.max(0.8, r), i % 2 ? "#388E3C" : "#2E7D32", 1, 0, -i * 0.8);
        }
        plein(vx, [-0.5, 16.5, -7], 1.1, 1, "#FFD54F");
      },
    },
    {
      id: "couronne-bougies", nom: "Couronne de bougies", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Une couronne de sapin piquée de baies rouges, et cinq bougies blanches qui brillent au-dessus de ta tête. Pour éclairer les longues nuits d'hiver.",
      forme3d: (vx) => {
        for (let x = -6; x <= 5; x++)
          for (let z = -6; z <= 5; z++) {
            const d = Math.hypot(x + 0.5, z + 0.5);
            if (d < 4.5 || d > 6.2) continue;
            vx.mettre(x, 8, z, (x * 7 + z * 3) % 5 === 0 ? "#C62828" : (x + z) % 2 ? "#2E7D32" : "#1B5E20");
            if ((x + z) % 3 === 0) vx.mettre(x, 9, z, "#388E3C");
          }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          const x = Math.round(Math.cos(a) * 5.2 - 0.5), z = Math.round(Math.sin(a) * 5.2 - 0.5);
          for (let y = 9; y <= 12; y++) vx.mettre(x, y, z, y === 12 ? "#FFF8E1" : "#FAFAFA");
          vx.mettre(x, 13, z, "#FFB300");
          vx.mettre(x, 14, z, "#FFEE58");
        }
      },
    },
    {
      id: "nid-oiseau", nom: "Nid d'oiseau", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un nid de brindilles sur la tête, trois œufs bleus bien au chaud, et le petit oiseau rouge qui veille dessus. Personne ne t'en voudra d'être un peu décoiffé.",
      forme3d: (vx) => {
        for (let x = -6; x <= 5; x++)
          for (let z = -6; z <= 5; z++) {
            const d = Math.hypot(x + 0.5, z + 0.5);
            if (d > 6) continue;
            vx.mettre(x, 8, z, (x * 3 + z) % 4 ? "#8D6E63" : "#5D4037");
            if (d > 3.8) for (let y = 9; y <= 10; y++) vx.mettre(x, y, z, (x + y * 2 + z) % 3 ? "#795548" : "#A1887F");
          }
        for (const [x, z] of [[-2, -1], [0, 1], [1, -2]]) plein(vx, [x + 0.5, 9.8, z + 0.5], 1.2, 1.2, "#81D4FA");
        // l'oiseau, posé sur le bord
        plein(vx, [4.5, 12, 0.5], 1.6, 1, "#E53935");
        plein(vx, [4.5, 13.8, 1.5], 1.1, 1, "#E53935");
        vx.mettre(4, 13, 3, "#FFB300");
        vx.mettre(5, 14, 2, "#212121");
      },
    },
    {
      id: "theiere", nom: "Théière de l'heure du thé", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Une théière de porcelaine blanche posée en équilibre sur la tête : son pied, sa panse ronde ceinte d'une frise bleue, son couvercle au bouton d'or, le long bec d'un côté et l'anse de l'autre. Il est toujours l'heure du thé.",
      forme3d: (vx) => {
        const P = ["#FFFFFF", "#F1F3F6", "#D9DEE5"];
        const B = ["#2D6CDF", "#1E4FAE"];
        const OR = "#E8B738";
        // le pied, posé sur la tête
        vx.rond(8, 2.6, P[2], 1, 0, 0);
        // la panse, ronde, et sa frise bleue à fleurs blanches
        plein(vx, [0, 12, 0], 3.9, 0.78, (x, y, z) => {
          if (y === 12) return (x + z + 20) % 3 === 0 ? P[0] : B[0];
          if (y === 11) return B[1];
          return y >= 13 ? P[0] : y <= 9 ? P[2] : P[1];
        });
        // le couvercle cerclé d'or, et son bouton
        vx.rond(15, 2.6, P[0], 1, 0, 0);
        vx.rond(15, 2.6, OR, 1, 0, 0, 2);
        vx.boite(-1, 16, -1, 1, 17, 1, B[0]);
        vx.boite(-1, 17, -1, 1, 18, 1, OR);
        // le bec, qui part du bas de la panse et remonte, et son bout doré
        tube(vx, [3.2, 10.5, 0], [5.6, 12, 0], 0.9, 0.9, () => P[1]);
        tube(vx, [5.6, 12, 0], [7, 14.5, 0], 0.6, 0.6, () => P[1]);
        vx.mettre(7, 15, -1, OR), vx.mettre(7, 15, 0, OR);
        // l'anse, de l'autre côté
        for (const [x, y] of [[-4, 14], [-5, 14], [-6, 13], [-6, 12], [-6, 11], [-5, 10], [-4, 10]])
          for (const z of [-1, 0]) vx.mettre(x, y, z, x === -6 && y === 12 ? OR : P[1]);
      },
    },
    {
      id: "chat-sur-tete", nom: "Chat qui dort sur ta tête", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Un chat roux tigré roulé en boule sur ta tête, qui dort à poings fermés, la queue enroulée autour de lui. Interdiction de bouger.",
      forme3d: (vx) => {
        const pelage = (x, y, z) => ((x + 9) % 3 === 0 ? "#BF6A1F" : y > 11 ? "#FFA040" : "#F28C28");
        plein(vx, [-0.5, 10.4, -1], 4.4, 0.6, pelage);
        // la tête, vers l'avant, posée sur les pattes
        plein(vx, [1.5, 11, 3], 2.2, 0.9, pelage);
        for (const x of [0, 3]) vx.mettre(x, 13, 3, "#F28C28"), vx.mettre(x, 14, 3, "#BF6A1F");
        vx.mettre(0, 11, 5, "#5D4037"), vx.mettre(1, 11, 5, "#5D4037"), vx.mettre(2, 11, 5, "#5D4037"), vx.mettre(3, 11, 5, "#5D4037");
        vx.mettre(1, 10, 5, "#F8BBD0"), vx.mettre(2, 10, 5, "#F8BBD0");
        // la queue qui fait le tour
        for (let i = 0; i < 9; i++) {
          const a = Math.PI * 0.2 + i * 0.36;
          vx.mettre(Math.round(Math.cos(a) * 4.8 - 0.5), 9, Math.round(-Math.sin(a) * 4.2 - 1), i === 8 ? "#FFE0B2" : "#E67E22");
        }
      },
    },
    {
      id: "pile-crepes", nom: "Pile de crêpes", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Quatre crêpes bien dorées empilées sur la tête, un carré de beurre qui fond au sommet et le sirop d'érable qui coule sur les bords.",
      forme3d: (vx) => {
        for (let i = 0; i < 4; i++) vx.rond(8 + i, 5.6 - (i % 2) * 0.3, (x, z, d) => (d > 4.9 ? "#B26A1E" : (x + z) % 3 ? "#E9A94B" : "#F2BD62"), 1, 0, 0);
        vx.boite(-2, 12, -2, 1, 13, 1, "#FFF59D");
        // le sirop : une nappe sur le dessus et des coulures
        vx.rond(12, 3.2, (x, z) => ((x + z) % 2 ? "#8D4E12" : "#A65E17"), 1, 0, 0, 1.9);
        for (const [x, z, h] of [[4, 0, 2], [-5, -2, 3], [1, 4, 1], [-2, -5, 2]]) for (let y = 11; y > 11 - h; y--) vx.mettre(x, y, z, "#8D4E12");
      },
    },
    {
      id: "bonnet-grenouille", nom: "Bonnet grenouille", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un bonnet vert pomme avec deux gros yeux ronds sur le dessus et des joues roses. Il ne coasse pas… presque jamais.",
      forme3d: (vx) => {
        calotte(vx, (x, y, z) => ((x + y + z) % 4 ? "#7CB342" : "#689F38"), 5);
        for (const x0 of [-3.5, 2.5]) {
          plein(vx, [x0, 9.8, 2], 1.9, 1, "#7CB342");
          vx.mettre(Math.floor(x0) - 1, 10, 4, "#FFFFFF"), vx.mettre(Math.floor(x0), 10, 4, "#FFFFFF");
          vx.mettre(Math.floor(x0), 10, 4, "#212121");
        }
        for (const x of [-5, 4]) vx.mettre(x, 5, 4, "#F48FB1");
      },
    },
    {
      id: "antennes-abeille", nom: "Antennes d'abeille", rarete: "commun", acces: "libre", categorie: "Brume & merveilles",
      description: "Un bandeau noir et deux antennes à ressort avec leurs pompons jaunes et noirs. Bzzz.",
      forme3d: (vx) => {
        bandeau(vx, "#212121");
        for (const s of [-1, 1]) {
          for (let y = 9; y <= 13; y++) vx.mettre(s < 0 ? -3 - Math.floor((y - 9) / 2) : 2 + Math.floor((y - 9) / 2), y, 0, "#212121");
          plein(vx, [s < 0 ? -5.5 : 4.5, 14.6, 0.5], 1.3, 1, (x, y) => (y % 2 ? "#FDD835" : "#212121"));
        }
      },
    },
    {
      id: "fez", nom: "Fez à pompon", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Le petit chapeau rouge en feutre, en forme de pot de fleurs renversé, avec son pompon noir qui se balance sur le côté. Très chic.",
      forme3d: (vx) => {
        for (let y = 8; y <= 12; y++) vx.rond(y, 4.4 - (y - 8) * 0.18, (x, z) => ((x + z + y) % 5 ? "#C62828" : "#B71C1C"), 1, 0, 0);
        vx.mettre(-1, 13, -1, "#212121");
        for (const [x, y] of [[0, 13], [1, 13], [2, 12], [3, 11], [3, 10], [4, 9]]) vx.mettre(x, y, -1, "#212121");
        vx.boite(4, 7, -2, 5, 9, 0, "#FFC107");
      },
    },
    {
      id: "couronne-cristaux", nom: "Couronne de cristaux", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Un cercle d'argent noirci d'où jaillissent des cristaux d'améthyste de toutes les tailles, qui brillent d'une lueur violette.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) for (const z of [-5, 4]) vx.mettre(x, 7, z, "#546E7A"), vx.mettre(x, 8, z, "#78909C");
        for (let z = -4; z <= 3; z++) for (const x of [-5, 4]) vx.mettre(x, 7, z, "#546E7A"), vx.mettre(x, 8, z, "#78909C");
        const CRIS = [[-4, 4, 3], [-1, 4, 5], [2, 4, 3], [4, 1, 4], [4, -3, 3], [-5, 0, 4], [-5, -3, 2], [0, -5, 3], [-3, -5, 2], [3, -5, 2]];
        for (const [x, z, h] of CRIS) for (let y = 9; y < 9 + h; y++) vx.mettre(x, y, z, y === 8 + h ? "#F3E5F5" : y % 2 ? "#AB47BC" : "#CE93D8");
        vx.mettre(-1, 13, 5, "#E1BEE7");
      },
    },
    {
      id: "chapeau-sapin", nom: "Sapin décoré", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Un petit sapin sur la tête, ses boules de toutes les couleurs, sa guirlande dorée et l'étoile au sommet. Noël, toute l'année.",
      forme3d: (vx) => {
        const boules = ["#E53935", "#FDD835", "#1E88E5", "#AB47BC"];
        for (let i = 0; i < 9; i++) {
          const r = 5.6 - i * 0.6;
          vx.rond(8 + i, r, (x, z, d) => (d > r - 1 && (x * 5 + z * 3 + i) % 7 === 0 ? boules[(x + z + i + 40) % 4] : i % 3 === 2 && d > r - 1 ? "#FFD54F" : (x + z) % 2 ? "#2E7D32" : "#1B5E20"), 1, 0, 0);
        }
        for (const [x, y] of [[-1, 17], [0, 17], [-1, 18], [0, 18]]) vx.mettre(x, y, -1, "#FFEB3B");
        vx.mettre(-2, 17, -1, "#FFF59D"), vx.mettre(1, 17, -1, "#FFF59D"), vx.mettre(-1, 19, -1, "#FFF59D");
      },
    },
  ];

  // ═══════════════════════════════ MASQUES ═══════════════════════════════
  const masques = [
    {
      id: "masque-hibou", nom: "Masque de hibou", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Le masque du hibou des forêts brumeuses : de grands yeux orange cerclés de plumes, un bec doré et deux aigrettes sur le dessus.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) for (let y = 1; y <= 8; y++) vx.mettre(x, y, 4, (x + y) % 3 ? "#8D6E63" : "#6D4C41");
        for (const cx of [-2.5, 1.5]) {
          for (let x = -5; x <= 4; x++)
            for (let y = 1; y <= 7; y++) {
              const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 4.5);
              if (d > 2.3) continue;
              vx.mettre(x, y, 5, d < 0.8 ? "#212121" : d < 1.6 ? "#FF9800" : "#FFF3E0");
            }
        }
        vx.mettre(-1, 2, 6, "#FFC107"), vx.mettre(0, 2, 6, "#FFC107"), vx.mettre(-1, 1, 6, "#FFA000");
        for (const x of [-5, -4, 3, 4]) vx.mettre(x, 9, 4, "#5D4037");
        vx.mettre(-5, 10, 4, "#4E342E"), vx.mettre(4, 10, 4, "#4E342E");
      },
    },
    {
      id: "lunettes-ski", nom: "Masque de ski", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Le grand masque de ski au verre miroir orangé, sa monture blanche et sa sangle élastique. Les pistes n'attendent que toi.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) vx.mettre(x, 4, -5, "#1E88E5"), vx.mettre(x, 5, -5, "#1565C0");
        for (let z = -5; z <= 4; z++) for (const x of [-5, 4]) vx.mettre(x, 4, z, "#1E88E5"), vx.mettre(x, 5, z, "#1565C0");
        for (let x = -5; x <= 4; x++) for (let y = 2; y <= 6; y++) {
          const bord = x === -5 || x === 4 || y === 2 || y === 6;
          vx.mettre(x, y, 5, bord ? "#FAFAFA" : y === 5 && x < -1 ? "#FFE0B2" : (x + y) % 3 ? "#FF7043" : "#FFAB40");
        }
        vx.mettre(-1, 2, 5, null);
      },
    },
    {
      id: "lunettes-coeur", nom: "Lunettes cœur", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Deux verres en forme de cœur, roses et brillants. Tout paraît plus beau à travers.",
      forme3d: (vx) => {
        // deux cœurs entiers (7 px de large), chacun centré sur un œil : ils dépassent un peu de la tête
        const COEUR = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
        for (const x0 of [-7, 0])
          COEUR.forEach((l, i) => [...l].forEach((ch, j) => {
            if (ch !== "#") return;
            const bord = i === 0 || j === 0 || j === 6 || COEUR[i + 1]?.[j] !== "#" || COEUR[i][j - 1] !== "#" || COEUR[i][j + 1] !== "#";
            const reflet = (i === 1 && j === 1) || (i === 1 && j === 2 && x0 < 0);
            vx.mettre(x0 + j, 6 - i, 5, reflet ? "#FFFFFF" : bord ? "#C2185B" : i < 3 ? "#FF4081" : "#F50057");
          }));
        // le pont entre les deux cœurs, et les branches jusqu'aux oreilles
        vx.mettre(-1, 5, 5, "#C2185B"), vx.mettre(0, 5, 5, "#C2185B");
        for (const x of [-6, 5]) vx.mettre(x, 5, 4, "#C2185B");
        for (const x of [-6, 5]) for (let z = 0; z <= 3; z++) vx.mettre(x, 5, z, "#C2185B");
      },
    },
    {
      id: "barbe-viking", nom: "Barbe tressée", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Une grande barbe rousse de navigateur du Nord, sa moustache épaisse et deux tresses ornées de perles d'argent. Parfaite contre le froid.",
      forme3d: (vx) => {
        // la barbe part de la bouche (rangée y = 1 du skin) et descend sous le menton ; la moustache
        // épaisse est posée juste sur la lèvre
        const roux = (x, y) => ((x + y) % 3 ? "#D84315" : "#BF360C");
        for (let x = -5; x <= 4; x++) for (let y = 0; y <= 1; y++) vx.mettre(x, y, 4, roux(x, y)), vx.mettre(x, y, 5, roux(x, y + 1));
        for (let x = -4; x <= 3; x++) vx.mettre(x, -1, 5, roux(x, -1)), vx.mettre(x, -1, 4, roux(x, 0));
        for (let x = -3; x <= 2; x++) vx.mettre(x, -2, 5, roux(x, -2));
        for (const x of [-3, -2, 1, 2]) vx.mettre(x, 1, 6, "#E64A19");
        for (const x of [-4, 3]) vx.mettre(x, 1, 6, "#BF360C");
        for (const x of [-3, 2]) for (let y = -7; y <= -3; y++) vx.mettre(x, y, 5, y === -5 ? "#CFD8DC" : roux(x, y));
      },
    },
    {
      id: "visiere-neon", nom: "Visière néon", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Une visière d'un seul tenant qui barre les yeux d'une lueur cyan, cerclée de métal sombre. Le futur est déjà là.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) {
          vx.mettre(x, 5, 5, "#263238");
          vx.mettre(x, 2, 5, "#263238");
          for (let y = 3; y <= 4; y++) vx.mettre(x, y, 5, (x + 10) % 4 === 0 ? "#E0F7FA" : "#00E5FF");
        }
        for (const x of [-6, 5]) for (let y = 2; y <= 5; y++) vx.mettre(x, y, 4, "#37474F");
        for (let z = -2; z <= 3; z++) vx.mettre(-6, 4, z, "#37474F"), vx.mettre(5, 4, z, "#37474F");
        vx.mettre(5, 5, 2, "#FF4081");
      },
    },
    {
      id: "nez-clown", nom: "Nez rouge", rarete: "commun", acces: "libre", categorie: "Brume & merveilles",
      description: "Une balle rouge toute ronde sur le bout du nez. Tout de suite, l'ambiance est meilleure.",
      forme3d: (vx) => {
        // une balle bien centrée sur le nez du skin (les deux colonnes du milieu, rangée y = 2)
        plein(vx, [0, 2.5, 5.5], 1.5, 1, (x, y, z) => (y >= 3 && x === -1 && z >= 6 ? "#FF8A80" : y <= 1 ? "#C62828" : "#E53935"));
      },
    },
    {
      id: "masque-chat", nom: "Masque de chat noir", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un loup de velours noir aux oreilles pointues, des yeux jaunes en amande, un petit nez rose et de longues moustaches.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) for (let y = 3; y <= 6; y++) vx.mettre(x, y, 5, (x === -3 || x === -2 || x === 1 || x === 2) && y === 4 ? "#FFEB3B" : "#212121");
        for (const [x, y] of [[-5, 7], [-4, 7], [-5, 8], [3, 7], [4, 7], [4, 8]]) vx.mettre(x, y, 5, "#212121");
        vx.mettre(-1, 2, 6, "#F48FB1"), vx.mettre(0, 2, 6, "#F48FB1");
        for (const [x, y] of [[-3, 2], [-4, 2], [-5, 3], [2, 2], [3, 2], [4, 3], [-4, 1], [-5, 1], [3, 1], [4, 1]]) vx.mettre(x, y, 6, "#FAFAFA");
      },
    },
    {
      id: "lunettes-3d", nom: "Lunettes 3D", rarete: "commun", acces: "libre", categorie: "Brume & merveilles",
      description: "Les lunettes en carton de la séance de cinéma, un verre rouge et un verre bleu. Le monde en relief !",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) vx.mettre(x, 5, 5, "#FAFAFA"), vx.mettre(x, 2, 5, "#FAFAFA");
        for (let x = -5; x <= 4; x++) for (let y = 3; y <= 4; y++) vx.mettre(x, y, 5, x === -5 || x === 4 || x === -1 || x === 0 ? "#FAFAFA" : x < 0 ? "#E53935" : "#00B8D4");
        for (const x of [-5, 4]) for (let z = 0; z <= 4; z++) vx.mettre(x, 4, z, "#EEEEEE");
      },
    },
    {
      id: "masque-ours", nom: "Museau d'ours brun", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Le museau d'un gros ours brun, sa truffe noire et ses deux oreilles rondes sur le dessus de la tête. Il a l'air gentil… normalement.",
      forme3d: (vx) => {
        vx.boite(-3, 0, 5, 3, 3, 7, (x, y) => ((x + y) % 3 ? "#A1887F" : "#BCAAA4"));
        vx.boite(-2, 2, 7, 2, 3, 8, "#212121");
        vx.mettre(-1, 1, 7, "#5D4037"), vx.mettre(0, 1, 7, "#5D4037");
        // les oreilles rondes, posées sur le dessus de la tête (et plus en l'air)
        for (const x0 of [-5, 3]) {
          vx.boite(x0, 8, -1, x0 + 2, 10, 1, "#6D4C41");
          vx.mettre(x0 + (x0 < 0 ? 1 : 0), 8, 1, "#D7CCC8"), vx.mettre(x0 + (x0 < 0 ? 1 : 0), 9, 1, "#BCAAA4");
        }
      },
    },
    {
      id: "masque-dragon-dore", nom: "Masque du dragon doré", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Le masque du dragon des fêtes du Nouvel An : rouge laqué, sourcils d'or, grands yeux ronds, cornes et longues moustaches qui flottent.",
      forme3d: (vx) => {
        for (let x = -5; x <= 4; x++) for (let y = 0; y <= 8; y++) vx.mettre(x, y, 4, y === 6 || y === 7 ? "#FFC107" : (x + y) % 3 ? "#C62828" : "#D32F2F");
        for (const x0 of [-4, 1]) vx.boite(x0, 4, 5, x0 + 3, 6, 6, (x) => (x === x0 + 1 ? "#212121" : "#FFFFFF"));
        vx.boite(-2, 0, 5, 2, 3, 8, (x, y, z) => (z === 7 && y === 2 ? "#212121" : y === 0 ? "#FFFFFF" : "#E53935"));
        for (const x of [-4, 3]) for (let y = 9; y <= 12; y++) vx.mettre(x + (x < 0 ? -(y - 9) % 2 : (y - 9) % 2), y, 2, y === 12 ? "#FFF59D" : "#FFC107");
        for (const s of [-1, 1]) for (let i = 0; i < 6; i++) vx.mettre(s < 0 ? -3 - i : 2 + i, 1 - Math.floor(i / 2), 7 - Math.floor(i / 3), "#FFD54F");
      },
    },
    {
      id: "masque-cerf", nom: "Masque du cerf des brumes", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Le masque du grand cerf qui hante les forêts embrumées : toute la tête sous un pelage fauve, de grands yeux noirs, un museau clair et sa truffe, des oreilles en feuille et des bois immenses qui se ramifient au-dessus de la tête.",
      visage: true,
      forme3d: (vx) => {
        // le pelage fauve sur toute la tête, plus clair sous le menton
        const fauve = (x, y, z) => (y <= 1 && z >= 3 ? "#E8C9A0" : (x * 3 + y * 5 + z * 7) % 11 === 0 ? "#B8793A" : (x + y * 2 + z) % 5 === 0 ? "#8D5524" : "#A1662F");
        calotte(vx, fauve, 0);
        for (let y = 0; y <= 7; y++) for (let x = -5; x <= 4; x++) vx.mettre(x, y, 4, fauve(x, y, 4));
        for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) vx.mettre(x, -1, z, z >= 2 ? "#E8C9A0" : fauve(x, -1, z));
        // le front plus sombre et la raie claire au-dessus du museau
        for (let x = -2; x <= 1; x++) vx.mettre(x, 7, 4, "#7A4A20");
        vx.mettre(-1, 6, 4, "#C8946A"), vx.mettre(0, 6, 4, "#C8946A");
        // les grands yeux noirs et brillants, posés sur ceux du skin
        for (const x of [-4, -3, 2, 3]) vx.mettre(x, 4, 4, "#141414"), vx.mettre(x, 3, 4, "#2A1A10");
        vx.mettre(-4, 4, 5, "#FFFFFF"), vx.mettre(2, 4, 5, "#FFFFFF");
        for (const x of [-4, -3, 2, 3]) vx.mettre(x, 5, 5, "#6A3E18");
        // le museau en avant, clair, et sa truffe noire
        vx.boite(-2, 0, 5, 2, 3, 7, (x, y, z) => (y === 0 ? "#D9B48A" : z === 6 && y === 2 ? "#E8C9A0" : "#C8946A"));
        vx.boite(-1, 1, 7, 1, 3, 8, (x, y) => (y === 2 ? "#141414" : "#2A2020"));
        vx.mettre(-2, 0, 7, "#7A4A20"), vx.mettre(1, 0, 7, "#7A4A20");
        // les oreilles en feuille, de chaque côté du haut de la tête, roses à l'intérieur
        for (const s of [-1, 1]) {
          const x = (d) => (s < 0 ? -6 - d : 5 + d);
          for (const [d, y] of [[0, 6], [0, 7], [1, 7], [1, 8], [2, 8], [2, 9], [3, 9]]) {
            vx.mettre(x(d), y, -1, "#8D5524");
            vx.mettre(x(d), y, 0, d >= 1 && d <= 2 && y >= 7 ? "#E8A898" : "#A1662F");
          }
        }
        // les bois immenses qui se ramifient au-dessus de la tête
        const bois = "#D7CCC8";
        for (const s of [-1, 1]) {
          const x0 = s < 0 ? -4 : 3;
          for (let y = 9; y <= 16; y++) vx.mettre(x0 + s * Math.floor((y - 9) / 3), y, -1, y < 11 ? "#BCAAA4" : bois);
          for (const [dy, l] of [[11, 3], [13, 2], [15, 2]]) for (let i = 1; i <= l; i++) vx.mettre(x0 + s * (Math.floor((dy - 9) / 3) + i), dy + Math.floor(i / 2), -1, "#BCAAA4");
          vx.mettre(x0 + s * 2, 17, -1, "#EFEBE9");
        }
      },
    },
  ];

  // ═══════════════════════════════ DOS ═══════════════════════════════
  const dos = [
    {
      id: "ailes-papillon-lune", nom: "Ailes du papillon-lune", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Les grandes ailes vert d'eau du papillon de nuit qui danse sous la lune, leurs ocelles dorées et leurs longues queues qui traînent vers le bas.",
      forme3d: (vx) => {
        ailes(vx, 8, -4, 15, (k, y) => {
          const haut = y >= 6 && y <= 15 - Math.floor(k * 0.4) && k <= 8;
          const bas = y >= 0 && y <= 6 && k <= 6 - Math.floor((6 - y) * 0.3);
          const queue = y < 0 && Math.abs(k - (5 + Math.floor(-y * 0.3))) <= 0;
          if (!haut && !bas && !queue) return null;
          if (Math.hypot(k - 4.5, y - 10) < 1.3) return "#FFB300";
          if (Math.hypot(k - 3.5, y - 3) < 1) return "#FFB300";
          if (k === 1 || y === 15 - Math.floor(k * 0.4)) return "#7E57C2";
          return (k + y) % 4 ? "#B9F6CA" : "#A5D6A7";
        });
      },
    },
    {
      id: "ailes-vitrail", nom: "Ailes de vitrail", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Des ailes comme les vitraux d'une cathédrale : du plomb sombre qui sertit des éclats de verre rouge, bleu, or et vert, qui s'allument à la lumière.",
      forme3d: (vx) => {
        const verres = ["#E53935", "#1E88E5", "#FDD835", "#43A047", "#8E24AA"];
        ailes(vx, 10, 2, 16, (k, y) => {
          if (y > 16 - Math.floor(k * 0.3) || y < 2 + Math.floor(k * 0.7)) return null;
          if (k % 3 === 0 || y % 4 === 0 || k === 10) return "#37474F";
          return verres[(Math.floor(k / 3) * 2 + Math.floor(y / 4)) % verres.length];
        });
      },
    },
    {
      id: "lanterne-dos", nom: "Lanterne de papier", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un bâton de bambou glissé dans le dos, et au bout, une lanterne de papier rouge qui se balance et éclaire ton chemin dans la brume.",
      forme3d: (vx) => {
        tube(vx, [-3, 2, -3.5], [5, 15, -3.5], 0.5, 0.5, (t) => (Math.floor(t * 8) % 3 === 0 ? "#827717" : "#AFB42B"));
        for (let y = 9; y <= 13; y++) for (let x = 5; x <= 8; x++) for (let z = -6; z <= -3; z++) {
          const bord = x === 5 || x === 8 || z === -6 || z === -3;
          if (!bord) continue;
          vx.mettre(x, y, z, y === 9 || y === 13 ? "#212121" : y === 11 ? "#FFCA28" : "#E53935");
        }
        vx.mettre(6, 14, -5, "#5D4037");
        vx.mettre(6, 8, -5, "#FFD54F");
      },
    },
    {
      id: "coquille-escargot", nom: "Coquille d'escargot", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Une grande coquille d'escargot en spirale sur le dos. Tu as toujours ta maison avec toi, et tu prends ton temps.",
      forme3d: (vx) => {
        for (let x = -6; x <= 5; x++)
          for (let y = 1; y <= 12; y++) {
            const dx = x + 0.5, dy = y - 6.5;
            const d = Math.hypot(dx, dy);
            if (d > 6) continue;
            const a = Math.atan2(dy, dx);
            const spirale = ((d - a * 0.95) % 2.6 + 2.6) % 2.6 < 0.8;
            const c = spirale ? "#5D4037" : d < 2 ? "#D7A86E" : "#C68642";
            for (let z = -3; z >= -3 - Math.max(1, Math.round(4 - d * 0.5)); z--) vx.mettre(x, y, z, z === -3 ? "#A1887F" : c);
          }
      },
    },
    {
      id: "horloge-dos", nom: "Horloge du temps perdu", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Une horloge de gousset bien ronde accrochée dans le dos, sous la tête : son boîtier d'or, son cadran d'ivoire, les douze heures marquées et ses aiguilles dorées qui tournent sans s'arrêter, et la chaînette qui pend du remontoir.",
      forme3d: (vx) => {
        // 11 × 11 pixels centrée sur un pixel (x = 0, y = 5) : bien ronde, de y = 0 à 10
        const R = 5.9;
        const GRANDES = new Set(["0,4", "4,0", "0,-4", "-4,0"]);
        const PETITES = new Set(["2,3", "3,2", "3,-2", "2,-3", "-2,-3", "-3,-2", "-3,2", "-2,3"]);
        for (let x = -5; x <= 5; x++)
          for (let y = 0; y <= 10; y++) {
            const X = x, Y = y - 5;
            const d = Math.hypot(X, Y);
            if (d > R) continue;
            vx.mettre(x, y, -3, "#9C6A0E"); // le dos du boîtier
            if (d > 4.9) {
              // le boîtier d'or, plus clair en haut à gauche
              const c = Y - X > 2 ? "#FFE082" : X - Y > 4 ? "#C98A10" : "#FFB300";
              vx.mettre(x, y, -4, c), vx.mettre(x, y, -5, c);
              continue;
            }
            // le cadran d'ivoire et ses douze heures
            const k = `${X},${Y}`;
            vx.mettre(x, y, -4, GRANDES.has(k) ? "#4E342E" : PETITES.has(k) ? "#A1887F" : d > 3.6 ? "#F3E2B8" : "#FFF8E1");
          }
        // les aiguilles dorées en relief, qui partent du pivot : la grande vers midi, la petite vers deux heures
        for (const [x, y, c] of [[0, 6, "#C9A227"], [0, 7, "#C9A227"], [0, 8, "#E8B738"], [1, 5, "#8C5A0C"], [2, 6, "#8C5A0C"]]) vx.mettre(x, y, -5, c);
        vx.mettre(0, 5, -5, "#FFD54A");
        vx.mettre(0, 5, -6, "#FFE082");
        // le remontoir en haut, et la chaînette qui pend jusqu'au bord du boîtier
        vx.boite(-1, 11, -5, 2, 12, -3, (x) => (x === 0 ? "#FFE082" : "#FFB300"));
        for (const [x, y, c] of [[2, 11, "#C98A10"], [3, 11, "#FFE082"], [4, 11, "#C98A10"], [4, 10, "#FFE082"], [5, 10, "#C98A10"], [5, 9, "#FFE082"], [5, 8, "#C98A10"]]) vx.mettre(x, y, -5, c);
      },
    },
    {
      id: "arc-en-ciel-dos", nom: "Arc-en-ciel", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Un arc-en-ciel qui s'élève de tes épaules et passe au-dessus de ta tête, posé sur deux petits nuages tout blancs.",
      forme3d: (vx) => {
        const B = ["#E53935", "#FB8C00", "#FDD835", "#43A047", "#1E88E5", "#8E24AA"];
        plaque(vx, -4, 1, -10, 9, 4, 19, (x, y) => {
          const d = Math.hypot(x + 0.5, y - 4);
          if (d > 9.6 || d < 4) return null;
          return B[Math.min(5, Math.floor((9.6 - d) / 0.95))];
        });
        for (const cx of [-7.5, 6.5]) plein(vx, [cx, 4.5, -4.5], 2.2, 0.7, "#FAFAFA");
      },
    },
    {
      id: "ballons-dos", nom: "Bouquet de ballons", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Quatre ballons de toutes les couleurs attachés à ton dos par des ficelles. Encore deux ou trois et tu t'envoles.",
      forme3d: (vx) => {
        const BAL = [[-4, 17, -6, "#E53935"], [1, 19, -7, "#1E88E5"], [4, 16, -5, "#FDD835"], [-1, 15, -8, "#43A047"]];
        for (const [x, y, z, c] of BAL) {
          tube(vx, [0, 8, -3.5], [x, y - 2.5, z], 0.1, 0.1, () => "#ECEFF1");
          plein(vx, [x, y, z], 1.9, 1.2, (a, b) => (b > y && a < x ? "#FFFFFF" : c));
        }
      },
    },
    {
      id: "cerf-volant", nom: "Cerf-volant", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un cerf-volant en losange, bleu et jaune, accroché dans le dos, et sa longue queue à nœuds de couleur qui pend jusqu'aux jambes.",
      forme3d: (vx) => {
        plaque(vx, -4, 1, -6, 5, -3, 11, (x, y) => {
          const dx = Math.abs(x + 0.5), dy = Math.abs(y - 4);
          if (dx / 6 + dy / 7 > 1) return null;
          if (dx < 0.6 || Math.abs(y - 4) < 0.6) return "#5D4037";
          return (x < 0) === (y > 4) ? "#1E88E5" : "#FDD835";
        });
        for (let y = -4; y >= -12; y--) vx.mettre(Math.round(Math.sin(y * 0.8)), y, -4, y % 3 === 0 ? ["#E53935", "#43A047", "#FB8C00"][(-y / 3) % 3 | 0] : "#ECEFF1");
      },
    },
    {
      id: "ailes-nuage", nom: "Ailes de nuage", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Deux ailes faites de nuages blancs et moelleux, dorés sur le dessus par le soleil couchant. Légères comme l'air.",
      forme3d: (vx) => {
        for (const s of [-1, 1])
          for (const [k, y, r] of [[2, 9, 2.6], [5, 11, 2.8], [8, 10, 2.4], [4, 7, 2.2], [7, 7, 2]]) plein(vx, [s * (3.5 + k), y, -4.5], r, 0.85, (x, yy) => (yy > y + 1 ? "#FFE0B2" : (x + yy) % 3 ? "#FAFAFA" : "#ECEFF1"));
      },
    },
    {
      id: "sac-plante", nom: "Plante en pot", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un pot en terre cuite porté comme un sac à dos, et une belle plante aux grandes feuilles découpées qui dépasse au-dessus de tes épaules.",
      forme3d: (vx) => {
        vx.boite(-3, 2, -7, 3, 8, -3, (x, y, z) => (y === 7 ? "#BF360C" : (x + z) % 3 ? "#D84315" : "#E64A19"));
        vx.boite(-2, 8, -6, 2, 9, -4, "#4E342E");
        const FEUILLES = [[-4, 13, -5, 2.2], [3, 14, -5, 2.4], [0, 16, -6, 2.3], [-1, 11, -4, 1.6], [2, 11, -6, 1.6]];
        for (const [x, y, z, r] of FEUILLES) plein(vx, [x, y, z], r, 0.7, (a, b, c) => ((a + b) % 3 === 0 ? "#1B5E20" : "#43A047"));
        for (let y = 9; y <= 14; y++) vx.mettre(0, y, -5, "#33691E");
      },
    },
    {
      id: "telescope-dos", nom: "Télescope de l'astronome", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Une longue lunette astronomique en laiton portée en travers du dos, avec sa sangle de cuir. Pour compter les étoiles du ciel de SparnaCraft.",
      forme3d: (vx) => {
        tube(vx, [-6, 2, -4], [6, 14, -4], 1.1, 1.8, (t) => (t < 0.25 ? "#B8860B" : Math.floor(t * 10) % 3 === 0 ? "#8D6E63" : "#FFC107"));
        vx.mettre(6, 15, -4, "#B3E5FC");
        for (let y = 1; y <= 11; y++) vx.mettre(Math.round(-4 + y * 0.7), y, 2, "#6D4C41");
      },
    },
    {
      id: "ailes-flammes-bleues", nom: "Ailes de flammes bleues", rarete: "mythique", acces: "points", categorie: "Brume & merveilles",
      description: "Des ailes faites de feu froid : des flammes bleues et blanches qui dansent, plus brûlantes au cœur qu'aux bords. Inoubliables.",
      forme3d: (vx) => {
        ailes(vx, 11, 1, 18, (k, y) => {
          const haut = 18 - Math.floor(k * 0.55) - (k % 2);
          const bas = 3 + Math.floor(k * 0.8);
          if (y > haut || y < bas) return null;
          const t = (y - bas) / Math.max(1, haut - bas);
          if (k <= 2) return "#E1F5FE";
          return t > 0.75 ? "#80D8FF" : t > 0.4 ? "#40C4FF" : k > 8 ? "#0091EA" : "#B3E5FC";
        }, 2);
      },
    },
  ];

  // ═══════════════════════════════ CAPES ═══════════════════════════════
  const C = (h) => hex(h);
  const capes = [
    {
      id: "cape-pasteque", nom: "Cape pastèque", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Une tranche de pastèque bien juteuse dans le dos : la chair rouge et ses pépins noirs, la bande blanche et l'écorce verte rayée.",
      face: (u, v) => {
        if (v >= 14) return (u % 2) ? C("#2E7D32") : C("#1B5E20");
        if (v === 13) return C("#C5E1A5");
        if ([[2, 3], [6, 2], [4, 6], [7, 8], [1, 9], [5, 11], [8, 5]].some(([x, y]) => x === u && y === v)) return C("#212121");
        return (u + v) % 5 ? C("#E53935") : C("#EF5350");
      },
    },
    {
      id: "cape-vitrail", nom: "Cape de vitrail", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Une rosace de vitrail dans le dos, ses éclats de couleurs sertis de plomb, qui semble s'éclairer de l'intérieur.",
      face: (u, v) => {
        const d = Math.hypot(u - 4.5, v - 6.5);
        if (Math.abs(d - 4.2) < 0.5 || u === 0 || u === 9 || v === 0 || v === 15 || v === 12) return C("#263238");
        if (d < 4.2) {
          const a = Math.floor(((Math.atan2(v - 6.5, u - 4.5) + Math.PI) / (Math.PI * 2)) * 8);
          if (d < 1.2) return C("#FFEB3B");
          return [C("#E53935"), C("#1E88E5"), C("#43A047"), C("#FDD835")][a % 4];
        }
        return (u + v) % 2 ? C("#5E35B1") : C("#3949AB");
      },
    },
    {
      id: "cape-foret-brume", nom: "Cape de la forêt brumeuse", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "La nuit sur une forêt de sapins, la brume qui flotte entre les arbres et la lune qui veille au-dessus. L'esprit de SparnaCraft.",
      face: (u, v) => {
        const sapin = (cx, h) => v >= 15 - h && Math.abs(u - cx) <= (v - (15 - h)) * 0.45;
        if (Math.hypot(u - 7, v - 3) < 1.6) return C("#E3EBFF");
        if (v === 11 || v === 12) return melange(C("#C8D6F5"), C("#22335F"), v === 11 ? 0.3 : 0.55);
        if (sapin(2, 8) || sapin(5, 6) || sapin(8, 9)) return C("#0E1A33");
        if ([[1, 2], [4, 1], [9, 6], [2, 6]].some(([x, y]) => x === u && y === v)) return C("#FFFFFF");
        return melange(C("#050812"), C("#1F3366"), v / 15);
      },
    },
    {
      id: "cape-coeur-pixel", nom: "Cape cœur de pixels", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un gros cœur rose en pixels sur fond violet sombre. Simple, efficace, plein d'amour.",
      face: (u, v) => {
        const C1 = ["..##..##..", ".########.", ".########.", "..######..", "...####...", "....##...."];
        const l = C1[v - 4];
        if (l && l[u] === "#") return v === 5 && (u === 2 || u === 3) ? C("#FFFFFF") : C("#FF4081");
        return (u + v) % 4 ? C("#311B92") : C("#4527A0");
      },
    },
    {
      id: "cape-champignons", nom: "Cape des champignons", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Des champignons rouges à pois blancs qui poussent sur la mousse d'un sous-bois. Ne pas manger, seulement admirer.",
      face: (u, v) => {
        const champi = (cx, cy) => {
          if (v === cy && Math.abs(u - cx) <= 2) return (u + v) % 2 ? C("#FFFFFF") : C("#E53935");
          if (v === cy - 1 && Math.abs(u - cx) <= 1) return u === cx ? C("#FFFFFF") : C("#E53935");
          if (v > cy && v <= cy + 2 && u === cx) return C("#FFF3E0");
          return null;
        };
        return champi(3, 4) || champi(7, 9) || champi(2, 12) || (v >= 14 ? C("#33691E") : (u * 3 + v) % 5 ? C("#4E342E") : C("#5D4037"));
      },
    },
    {
      id: "cape-volcan", nom: "Cape du volcan", rarete: "epique", acces: "points", categorie: "Brume & merveilles",
      description: "Un volcan en pleine éruption sous un ciel de cendres : la lave qui jaillit du cratère et coule sur ses flancs.",
      face: (u, v) => {
        const flanc = v >= 6 && Math.abs(u - 4.5) <= (v - 6) * 0.5 + 0.8;
        if (flanc) return Math.abs(u - 4.5) < 0.7 && v < 12 ? C("#FF6D00") : (u + v) % 3 ? C("#3E2723") : C("#4E342E");
        if (v < 6 && Math.abs(u - 4.5 + Math.sin(v) * 0.7) < (6 - v) * 0.35 + 0.4) return v < 2 ? C("#FFEB3B") : C("#FF9100");
        return melange(C("#B71C1C"), C("#212121"), v / 15);
      },
    },
    {
      id: "cape-monts-brumeux", nom: "Cape des Monts brumeux", rarete: "legendaire", acces: "points", categorie: "Brume & merveilles",
      description: "Les montagnes de SparnaCraft sous la lune, noyées dans la brume bleue : le paysage du site, brodé sur ta cape.",
      face: (u, v) => {
        if (Math.hypot(u - 6.5, v - 3) < 1.8) return C("#FFFFFF");
        const mont1 = v >= 7 + Math.abs(u - 3) * 0.8;
        const mont2 = v >= 9 + Math.abs(u - 7.5) * 0.7;
        if (v === 12 || v === 13) return melange(C("#BCD0FF"), C("#17264D"), (v - 12) * 0.3 + 0.2);
        if (mont2) return C("#17264D");
        if (mont1) return C("#243A70");
        if ([[1, 1], [3, 3], [8, 7], [0, 5]].some(([x, y]) => x === u && y === v)) return C("#E3EBFF");
        return melange(C("#050812"), C("#1F3366"), v / 12);
      },
    },
    {
      id: "cape-ruche", nom: "Cape de la ruche", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Des alvéoles de miel dorées, une goutte qui coule et une petite abeille qui butine en haut. Doux comme le miel.",
      face: (u, v) => {
        if (u === 7 && v === 2) return C("#212121");
        if ((u === 6 || u === 8) && v === 2) return C("#E3F2FD");
        if (u === 7 && v === 3) return C("#FDD835");
        const decal = Math.floor(v / 3) % 2 ? 1 : 0;
        if (v % 3 === 0 || (u + decal) % 4 === 0) return C("#8D5A00");
        return (u + v) % 3 ? C("#FFB300") : C("#FFCA28");
      },
    },
    {
      id: "cape-tigre", nom: "Cape du tigre", rarete: "rare", acces: "points", categorie: "Brume & merveilles",
      description: "Un pelage de tigre orange vif, ses rayures noires qui ondulent et le blanc du ventre sur les bords. Le roi de la jungle, c'est toi.",
      face: (u, v) => {
        if (u === 0 || u === 9) return C("#FFF3E0");
        const r = Math.sin(v * 1.1 + u * 0.35) + Math.sin(v * 0.4 - u * 0.2);
        if (r > 1.25) return C("#212121");
        return (u + v) % 4 ? C("#FB8C00") : C("#F57C00");
      },
    },
  ];

  return { chapeaux, masques, ailes: dos, capes };
};
