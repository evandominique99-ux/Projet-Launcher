// Les épées et les sabres, décrits en 3D (forme3d) : de travers dans le dos, rangés dans leur
// fourreau avec la bandoulière sur la poitrine, ou à la ceinture, la garde contre la hanche.
// Ce sont deux styles de forme ; les styles de couleur s'y ajoutent (stylesCouleur).
//
// Repère du corps (voir modeles-3d.js) : x de -4 (droite du joueur) à 4, y de 0 (la taille) à 12 (les
// épaules), z de -2 (le dos) à 2 (la poitrine). Derrière le dos : z ≤ -3.
"use strict";

/** Un tube le long de a → b : section en ellipse (rw dans le plan du dos, rz en profondeur).
 *  couleur(t, x, y, z) avec t de 0 (en a) à 1 (en b). */
function tube(vx, a, b, rw, rz, couleur) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d) || 1;
  // une direction perpendiculaire, dans le plan (x, y) quand c'est possible
  let p = [-d[1], d[0], 0];
  if (Math.hypot(...p) < 1e-6) p = [1, 0, 0];
  const np = Math.hypot(...p);
  p = p.map((k) => k / np);
  // la troisième direction : d × p
  const u = d.map((k) => k / L);
  const q = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]];
  for (let s = 0; s <= L; s += 0.3) {
    const t = s / L;
    const c = [a[0] + u[0] * s, a[1] + u[1] * s, a[2] + u[2] * s];
    for (let i = -rw; i <= rw + 1e-6; i += 0.4)
      for (let j = -rz; j <= rz + 1e-6; j += 0.4) {
        if ((i * i) / ((rw + 0.2) ** 2) + (j * j) / ((rz + 0.2) ** 2) > 1) continue;
        const x = Math.floor(c[0] + p[0] * i + q[0] * j);
        const y = Math.floor(c[1] + p[1] * i + q[1] * j);
        const z = Math.floor(c[2] + p[2] * i + q[2] * j);
        vx.mettre(x, y, z, couleur(t, x, y, z));
      }
  }
}

/** La bandoulière : de l'épaule gauche à la hanche droite, sur la poitrine et dans le dos. */
function bandouliere(vx, couleur, boucle) {
  for (let y = 0; y < 12; y++) {
    const x = Math.round(-4 + (y / 11) * 7);
    for (const z of [2, -3]) for (const dx of [0, 1]) vx.mettre(x + dx, y, z, couleur);
  }
  for (let z = -3; z <= 2; z++) vx.mettre(3, 12, z, couleur);
  if (boucle) vx.mettre(0, 6, 3, boucle);
}

/** La ceinture, tout autour de la taille, et sa boucle devant. */
function ceinture(vx, couleur, boucle) {
  for (let y = 0; y < 2; y++) {
    for (let x = -4; x < 4; x++) {
      vx.mettre(x, y, 2, couleur);
      vx.mettre(x, y, -3, couleur);
    }
    for (let z = -3; z <= 2; z++) {
      vx.mettre(-5, y, z, couleur);
      vx.mettre(4, y, z, couleur);
    }
  }
  vx.mettre(-1, 0, 3, boucle);
  vx.mettre(0, 0, 3, boucle);
  vx.mettre(-1, 1, 3, boucle);
  vx.mettre(0, 1, 3, boucle);
}

/** Une épée : du bout (a) au pommeau (b). Le fourreau couvre la lame s'il existe. */
function lame(vx, a, b, e) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const tg = 1 - (e.poignee || 4.2) / L; // la garde
  const pt = (t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
  const g = pt(tg);
  // la lame, ou son fourreau
  if (e.fourreau) {
    const [c1, c2] = e.fourreau;
    tube(vx, a, g, e.largeur || 0.9, e.epaisseur || 0.8, (t) => (t < 0.07 || Math.abs(t - 0.5) < 0.03 || t > 0.96 ? c2 : c1));
  } else {
    const [l1, l2] = e.lame;
    tube(vx, a, g, e.largeur || 0.9, e.epaisseur || 0.5, (t, x, y) => (e.lumiere ? l1 : (x + y) % 3 === 0 ? l1 : l2));
    if (e.trous) for (const t of e.trous) vx.m.delete(pt(t).map(Math.floor).join(","));
  }
  // la garde : une barre en travers
  const d = [b[0] - a[0], b[1] - a[1]];
  const nd = Math.hypot(...d) || 1;
  const p = [-d[1] / nd, d[0] / nd];
  const lg = e.garde ? e.garde[1] : 2.6;
  if (e.garde) tube(vx, [g[0] - p[0] * lg, g[1] - p[1] * lg, g[2]], [g[0] + p[0] * lg, g[1] + p[1] * lg, g[2]], 0.5, 0.6, () => e.garde[0]);
  // la poignée tressée, puis le pommeau
  const [p1, p2] = e.poignee2 || ["#2B1D14", "#5D4037"];
  tube(vx, g, pt(0.97), 0.55, 0.55, (t, x, y) => ((x + y) % 2 ? p1 : p2));
  if (e.pommeau) tube(vx, pt(0.96), b, 0.9, 0.9, () => e.pommeau);
}

/** Une épée en cosmétique de dos : « dos » (de travers, garde au-dessus de l'épaule droite) et
 *  « ceinture » (à la hanche gauche), selon `formes` (la première est celle par défaut). */
function epee(def) {
  const formes = def.formes || ["dos", "ceinture"];
  const NOMS = { dos: "Dans le dos", ceinture: "À la ceinture" };
  const k = def.taille || 1;
  return {
    ...def,
    stylesCouleur: true,
    styles: formes.map((f) => ({ id: f, nom: NOMS[f], forme: f })),
    forme3d: (vx, s) => {
      const forme = (s && s.forme) || formes[0];
      const lames = def.lames || [def];
      if (forme === "ceinture") {
        ceinture(vx, def.cuir || "#3E2723", def.boucle || "#E8B738");
        lames.forEach((e, i) => {
          const dz = i * 1.3;
          lame(vx, [4.6 + i * 0.2, -9 * k, -5.5 - dz], [4.6 + i * 0.2, 4 + 1.2 * k, 4.5 - dz * 0.3], { ...def, ...e });
        });
      } else {
        bandouliere(vx, def.cuir || "#3E2723", def.boucle);
        // le pommeau juste au-dessus de l'épaule (y = 13,5 : les épaules sont à 12, le haut de la
        // tête à 20) ; la pointe descend d'autant plus bas que l'épée est longue
        const haut = 13.5;
        const bas = haut - (15 + 5.5 * k + 4 * k - 4);
        lames.forEach((e, i) => {
          const dx = (i - (lames.length - 1) / 2) * 2.2;
          lame(vx, [-6.5 * k + dx, bas, -4.2 - i * 0.6], [5.5 * k + dx, haut, -4.2 - i * 0.6], { ...def, ...e });
        });
      }
    },
  };
}

module.exports = { epee, tube, bandouliere, ceinture, lame };
