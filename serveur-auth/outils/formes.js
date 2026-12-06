// Petits outils de forme pour les modèles 3D (voir modeles-3d.js pour les repères).
"use strict";

/** Une pièce posée de travers dans le plan du dos : pour chaque voxel (x, y) du cadre et chaque z de
 *  `zs`, f(u, v, z) → couleur ou null. v se mesure le long de l'axe (de l'origine `o` vers le haut,
 *  incliné de `angle` radians vers +x), u en travers (u > 0 vers le bas à droite de l'axe). */
function deTravers(vx, [ox, oy], angle, [x1, x2, y1, y2], zs, f) {
  const a = [Math.sin(angle), Math.cos(angle)];
  const p = [Math.cos(angle), -Math.sin(angle)];
  for (let x = x1; x <= x2; x++)
    for (let y = y1; y <= y2; y++) {
      const dx = x + 0.5 - ox;
      const dy = y + 0.5 - oy;
      const v = dx * a[0] + dy * a[1];
      const u = dx * p[0] + dy * p[1];
      for (const z of zs) {
        const c = f(u, v, z, x, y);
        if (c) vx.mettre(x, y, z, c);
      }
    }
}

/** Le point (x, y) est-il dans le polygone ? */
function dansPolygone(pts, x, y) {
  let dedans = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

/** Une étoile à cinq branches, pointe en haut, de rayon R (rayon intérieur ri·R), centrée en 0. */
function dansEtoile(R, x, y, ri = 0.42) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? R * ri : R;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return dansPolygone(pts, x, y);
}

/** La sangle d'un objet de dos : de l'épaule gauche à la hanche droite, sur la poitrine et dans le dos.
 *  Sur l'épaule (y = 12), elle reste de z = -2 à 2 : rien n'entre dans la tête, et le modèle ne
 *  redescend pas. `sens` -1 : de l'épaule droite à la hanche gauche. */
function sangle(vx, couleur, sens = 1) {
  for (let y = 0; y < 12; y++) {
    const x = sens > 0 ? Math.round(-4 + (y / 11) * 7) : Math.round(3 - (y / 11) * 7) - 1;
    for (const z of [2, -3]) for (const dx of [0, 1]) vx.mettre(x + dx, y, z, couleur);
  }
  for (let z = -2; z <= 2; z++) vx.mettre(sens > 0 ? 3 : -4, 12, z, couleur);
}

/** Un éclair en zigzag : la ligne brisée `pts` ([x, y]) tracée à la profondeur z, cœur blanc et
 *  reflets bleus. */
function eclair(vx, pts, z, [coeur, halo] = ["#F2FCFF", "#6FD6FF"]) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)));
    let avant = null;
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x1 + ((x2 - x1) * k) / n);
      const y = Math.round(y1 + ((y2 - y1) * k) / n);
      // un trait continu : un pas en diagonale passe par le pixel du coin
      if (avant && avant[0] !== x && avant[1] !== y) vx.mettre(x, avant[1], z, halo);
      vx.mettre(x, y, z, coeur);
      // et un halo bleu derrière le cœur blanc
      vx.mettre(x, y, z - 1, halo);
      avant = [x, y];
    }
  }
}

/** Un éclair sur le côté du corps : la ligne brisée `pts` ([z, y]) dans le plan x = `x`, le halo
 *  un pixel plus loin vers l'extérieur. */
function eclairCote(vx, x, pts, couleurs) {
  // eclair() trace dans un plan (a, b) à la profondeur 0, et le halo à -1 : ici a = z, b = y,
  // et la profondeur devient la distance au corps
  const dehors = x < 0 ? -1 : 1;
  eclair({ mettre: (z, y, k, c) => vx.mettre(x - k * dehors, y, z, c) }, pts, 0, couleurs);
}

module.exports = { deTravers, dansPolygone, dansEtoile, sangle, eclair, eclairCote };
