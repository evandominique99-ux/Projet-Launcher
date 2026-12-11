// L'économie des cosmétiques : la rareté et le prix de base de chacun, calculés à la génération
// (appelé par generer-cosmetiques.js juste avant d'écrire le catalogue).
//
// - La rareté suit le travail visible : un cosmétique simple, avec peu de détails, est commun ; les
//   plus détaillés (nombre de cubes et de couleurs du modèle 3D, styles, pièces animées ; pour une
//   cape, ses couleurs et le dessin de son motif) montent jusqu'à mythique. Le classement se fait
//   dans chaque type (capes, chapeaux, masques, dos) pour que chacun ait ses pièces rares.
// - Le prix de base dépend de la rareté, et de la place dans la rareté (le plus beau des légendaires
//   coûte plus que le plus simple). Le serveur le fait ensuite bouger selon la demande (serveur.js).
// - Huit pièces sont offertes à l'inscription : 2 capes, 2 chapeaux, 2 masques, 2 sacs à dos, les
//   plus réussies des communes. Tout le reste s'achète, se gagne en coffre ou à la loterie.
//
// Dosage (un joueur actif gagne ~10 jetons par jour : votes, loterie, coffres, succès) :
//   commun ~40 (4 jours), rare ~100 (10 jours), épique ~250 (3-4 semaines),
//   légendaire ~600 (2 mois), mythique ~1 500 (5 mois). Les accès à part (équipe, saison, parrainage,
//   secrets, pièces uniques, dons, votes, gros lot) ne changent pas.
"use strict";

const fs = require("fs");
const path = require("path");
const png = require("../png");

const BASE = { commun: 40, rare: 100, epique: 250, legendaire: 600, mythique: 1500 };
/** Les seuils de rareté, en part du classement de chaque type (du moins au plus détaillé). */
const SEUILS = [["commun", 0.3], ["rare", 0.62], ["epique", 0.84], ["legendaire", 0.96], ["mythique", 1]];
/** Ce qui se rééquilibre : ce qui s'achète, ce qui était gratuit, et la loterie (sauf le gros lot). */
const REVUS = new Set(["points", "libre", "loterie"]);
const OFFERTS_PAR_TYPE = 2;

/** Le détail d'un modèle 3D : ses cubes, ses couleurs, ses pièces animées. */
function detailModele(fichier) {
  try {
    const m = JSON.parse(fs.readFileSync(fichier, "utf8"));
    const cubes = m.parties.reduce((n, p) => n + p.cubes.length, 0);
    const couleurs = new Set(m.parties.flatMap((p) => p.cubes.map((c) => c[6]))).size;
    const anime = m.parties.some((p) => p.tourne || p.anim || p.balance);
    return Math.log(1 + cubes) + 1.3 * Math.log(1 + couleurs) + (m.parties.length > 1 ? 0.5 : 0) + (anime ? 0.5 : 0);
  } catch {
    return 0;
  }
}
/** Le détail d'une cape : les couleurs et le dessin du devant (les changements d'un pixel au voisin). */
function detailCape(fichier) {
  try {
    const { largeur, pixels } = png.decoder(fs.readFileSync(fichier));
    const px = (x, y) => { const o = (y * largeur + x) * 4; return pixels[o + 3] < 8 ? "" : `${pixels[o]},${pixels[o + 1]},${pixels[o + 2]}`; };
    const couleurs = new Set();
    let traits = 0;
    // le devant de la cape : x 1 à 10, y 1 à 16
    for (let y = 1; y <= 16; y++)
      for (let x = 1; x <= 10; x++) {
        const c = px(x, y);
        couleurs.add(c);
        if (x < 10 && px(x + 1, y) !== c) traits++;
        if (y < 16 && px(x, y + 1) !== c) traits++;
      }
    return 1.3 * Math.log(1 + couleurs.size) + 0.9 * Math.log(1 + traits);
  } catch {
    return 0;
  }
}

/** Rééquilibre le catalogue en place ; renvoie un résumé pour la console. */
function equilibrer(catalogue, sortie) {
  const dossiers = { cape: "capes", chapeau: "chapeaux", masque: "masques", ailes: "ailes" };
  const resume = {};
  for (const type of Object.keys(dossiers)) {
    const pool = catalogue.filter((c) => c.type === type && REVUS.has(c.acces) && !c.jackpot && !c.unique && !c.surMesure && !c.prestige);
    for (const c of pool) {
      let s = c.modele ? detailModele(path.join(sortie, "modeles", c.id + ".json")) : 0;
      if (type === "cape") s = Math.max(s, detailCape(path.join(sortie, "capes", c.id + ".png")));
      s += Math.min(0.6, 0.12 * Math.max(0, (c.styles || []).length - 1)); // ses styles de couleur
      if (c.elytres) s += 0.6; // de vraies ailes, qui s'ouvrent avec des élytres
      c._detail = s;
    }
    pool.sort((a, b) => a._detail - b._detail || a.id.localeCompare(b.id));
    pool.forEach((c, i) => {
      const q = pool.length > 1 ? i / (pool.length - 1) : 0;
      const [rarete] = SEUILS.find(([, s]) => q <= s);
      c.rarete = rarete;
      // la place dans sa rareté : de 0,85 à 1,25 fois le prix de base
      const debut = SEUILS[SEUILS.findIndex(([r]) => r === rarete) - 1]?.[1] ?? 0;
      const fin = SEUILS.find(([r]) => r === rarete)[1];
      const dedans = fin > debut ? (q - debut) / (fin - debut) : 0;
      c.prix = Math.round((BASE[rarete] * (0.85 + 0.4 * Math.max(0, Math.min(1, dedans)))) / 5) * 5;
      if (c.acces === "libre") c.acces = "points";
    });
    // les offerts : les plus réussis des communs (pour le dos : des sacs, si possible)
    const communs = pool.filter((c) => c.rarete === "commun" && c.acces === "points").reverse();
    const preferes = type === "ailes" ? [...communs.filter((c) => /sac/i.test(c.categorie + " " + c.nom)), ...communs] : communs;
    const offerts = [...new Set(preferes)].slice(0, OFFERTS_PAR_TYPE);
    for (const c of offerts) {
      c.acces = "libre";
      c.prix = 0;
      c.offert = true;
    }
    for (const c of pool) delete c._detail;
    resume[type] = { revus: pool.length, offerts: offerts.map((c) => c.nom) };
  }
  return resume;
}

module.exports = { equilibrer, BASE };
