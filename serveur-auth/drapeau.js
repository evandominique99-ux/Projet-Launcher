// Le drapeau de faction : une toile de 8 × 12 pixels portée à plat dans le dos (sans manche), tenue
// par une barre dorée posée sur les épaules. Le joueur y dessine l'emblème de son clan sur le site,
// comme la cape sur mesure. Utilisé par le générateur (le dessin d'origine) et par le serveur (le
// modèle 3D et le calque du skin de chaque joueur, depuis son dessin).
//
// Le dessin se lit vu de dos, comme les autres joueurs le voient : pixel (u, v), u de 0 (à gauche)
// à 7, v de 0 (en haut) à 11 ; dans le modèle, x = 3 - u, y = 11 - v (repères de modeles-3d.js).
"use strict";

const L = 8;
const H = 12;
const OR = "#E3B341";
const OR_SOMBRE = "#9C6E1E";

/** Le dessin d'origine : bleu nuit et or, un écu et une étoile. */
const DEFAUT = (() => {
  const px = [];
  for (let v = 0; v < H; v++)
    for (let u = 0; u < L; u++) {
      let c = (u + v) % 2 ? "#283593" : "#23308a";
      if (u === 0 || u === 7) c = "#1a237e";
      // l'écu doré
      const dans = v >= 3 && v <= 9 && u >= 2 && u <= 5 && !(v === 9 && (u === 2 || u === 5));
      if (dans) c = v === 3 || u === 2 || u === 5 || v === 9 ? "#e3b341" : "#c62828";
      if ((u === 3 || u === 4) && (v === 5 || v === 6)) c = "#fdd835";
      px.push(c);
    }
  return px;
})();

/** Pose le drapeau dans un nuage de voxels (`vx.mettre(x, y, z, couleur)`). */
function voxels(vx, pixels) {
  const px = pixels && pixels.length === L * H ? pixels : DEFAUT;
  // la toile, un pixel d'épaisseur, juste derrière le dos
  for (let v = 0; v < H; v++) for (let u = 0; u < L; u++) vx.mettre(3 - u, 11 - v, -4, px[v * L + u]);
  // la frange dorée en bas, une dent sur deux
  for (let u = 0; u < L; u += 2) vx.mettre(3 - u, -1, -4, OR);
  // la barre en travers des épaules, ses deux pommeaux, et les attaches sur les épaules
  for (let x = -5; x <= 4; x++) vx.mettre(x, 12, -4, x === -5 || x === 4 ? OR_SOMBRE : OR);
  vx.mettre(-6, 12, -4, OR);
  vx.mettre(5, 12, -4, OR);
  for (const x of [-3, 2]) for (let z = -3; z <= 1; z++) vx.mettre(x, 12, z, OR_SOMBRE);
}

/** Les couleurs d'un dessin envoyé : 96 couleurs « #rrggbb », ou null s'il n'est pas valable. */
function valider(pixels) {
  if (!Array.isArray(pixels) || pixels.length !== L * H) return null;
  if (!pixels.every((p) => typeof p === "string" && /^#[0-9a-fA-F]{6}$/.test(p))) return null;
  return pixels.map((p) => p.toLowerCase());
}

/** Le calque du skin (64 × 64, transparent) : la toile sur le dos du calque du corps (32..39,
 *  36..47), pour le jeu sans mod. */
function calque(pixels) {
  const px = new Uint8Array(64 * 64 * 4);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  for (let v = 0; v < H; v++) for (let u = 0; u < L; u++) px.set([...rgb(pixels[v * L + u]), 255], ((36 + v) * 64 + 32 + u) * 4);
  return px;
}

module.exports = { L, H, DEFAUT, voxels, valider, calque };
