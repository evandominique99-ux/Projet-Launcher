// Les cosmétiques SparnaCraft en 3D dans Horizon (Minecraft 26.3 en Rust), sans aucun mod.
//
// Horizon dessine des cosmétiques en 3D (chapeaux, objets de dos…) qu'il lit sur un service web :
// le launcher le lance avec HORIZON_COSMETICS_API=<ce serveur>, et ce module répond comme ce service
// (docs/cosmetics.md d'Horizon) :
//   POST /v1/worn  { "players": ["<uuid sans tirets>", …] } → ce que porte chaque joueur
//   GET  /v1/items/<id>?hash=…                              → l'objet au format d'Horizon
//
// Un objet Horizon a au plus 21 boîtes (512 sommets) et une texture de 64 × 64 au plus. Nos modèles
// (outils/modeles-3d.js) sont faits de beaucoup de petits cubes de couleur : on les regroupe en 21
// boîtes au plus, puis chaque face de boîte reçoit, en texture, la couleur du premier cube qu'on
// voit en regardant à travers elle (transparent s'il n'y a rien). Si la texture ne tient pas en
// 64 × 64, l'objet est refait en voxels de 2 pixels, affiché deux fois plus grand.
//
// Repère d'Horizon : pixels, y vers le bas, le visage vers -z ; os de la tête : pivot au cou ; os du
// corps : pivot en haut du corps (les épaules). Le nôtre : y vers le haut, le visage vers +z.
"use strict";

const crypto = require("crypto");
const png = require("./png");

const MAX_BOITES = 21;
const TEXTURE = 64;
const PORTEE = 24;

/** Nos cubes (repère de l'os) → voxels dans le repère d'Horizon, relatifs au pivot de la partie. */
function voxelsHorizon(partie, pivotH) {
  const tete = partie.os === "tete";
  const vers = (x, y, z) => [x, tete ? -y : 12 - y, -z];
  const vox = new Map();
  for (const [x1, y1, z1, x2, y2, z2, c] of partie.cubes)
    for (let x = x1; x < x2; x++)
      for (let y = y1; y < y2; y++)
        for (let z = z1; z < z2; z++) {
          // le voxel (x, y, z) occupe [x, x+1] … : son coin min dans le repère d'Horizon
          const [X, Y, Z] = vers(x, y + 1, z + 1);
          vox.set(`${X - pivotH[0]},${Y - pivotH[1]},${Z - pivotH[2]}`, c);
        }
  return vox;
}

/** Voxels regroupés deux par deux dans chaque direction (un voxel plein s'il en contient un). */
function grossir(vox) {
  const comptes = new Map();
  for (const [k, c] of vox) {
    const [x, y, z] = k.split(",").map(Number);
    const g = `${Math.floor(x / 2)},${Math.floor(y / 2)},${Math.floor(z / 2)}`;
    if (!comptes.has(g)) comptes.set(g, new Map());
    const m = comptes.get(g);
    m.set(c, (m.get(c) || 0) + 1);
  }
  const res = new Map();
  for (const [g, m] of comptes) res.set(g, [...m.entries()].sort((a, b) => b[1] - a[1])[0][0]);
  return res;
}

const volume = (b) => (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);
const union = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])];

/** La forme (sans les couleurs) en boîtes : fusion des voxels, puis des boîtes deux à deux (celles
 *  qui ajoutent le moins de vide) jusqu'à `max` boîtes. */
function boites(vox, max) {
  const ens = new Set(vox.keys());
  const pts = [...ens].map((k) => k.split(",").map(Number)).sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  const vu = new Set();
  let liste = [];
  for (const [x, y, z] of pts) {
    if (vu.has(`${x},${y},${z}`)) continue;
    let x2 = x;
    while (ens.has(`${x2 + 1},${y},${z}`) && !vu.has(`${x2 + 1},${y},${z}`)) x2++;
    for (let i = x; i <= x2; i++) vu.add(`${i},${y},${z}`);
    liste.push([x, y, z, x2 + 1, y + 1, z + 1]);
  }
  // rangées identiques empilées en y puis en z
  for (const axe of [1, 2]) {
    const groupes = new Map();
    for (const b of liste) {
      const k = axe === 1 ? `${b[0]},${b[3]},${b[2]},${b[5]}` : `${b[0]},${b[3]},${b[1]},${b[4]}`;
      if (!groupes.has(k)) groupes.set(k, []);
      groupes.get(k).push(b);
    }
    const res = [];
    for (const g of groupes.values()) {
      g.sort((a, b) => a[axe] - b[axe]);
      let cur = g[0].slice();
      for (let i = 1; i < g.length; i++) {
        if (g[i][axe] === cur[axe + 3]) cur[axe + 3] = g[i][axe + 3];
        else res.push(cur), (cur = g[i].slice());
      }
      res.push(cur);
    }
    liste = res;
  }
  while (liste.length > max) {
    let meilleur = null;
    for (let i = 0; i < liste.length; i++)
      for (let j = i + 1; j < liste.length; j++) {
        const u = union(liste[i], liste[j]);
        const perte = volume(u) - volume(liste[i]) - volume(liste[j]);
        if (!meilleur || perte < meilleur[0]) meilleur = [perte, i, j, u];
      }
    const [, i, j, u] = meilleur;
    liste = liste.filter((_, k) => k !== i && k !== j);
    // une boîte entièrement dans la nouvelle n'a plus lieu d'être
    liste = liste.filter((b) => !(b[0] >= u[0] && b[1] >= u[1] && b[2] >= u[2] && b[3] <= u[3] && b[4] <= u[4] && b[5] <= u[5]));
    liste.push(u);
  }
  return liste;
}

/** Place les rectangles de texture (largeur 2(d + w), hauteur d + h) dans 64 × 64 : d'abord en
 *  étagères (les objets qui tiennent ainsi gardent leur texture), sinon en « ligne d'horizon » (chaque
 *  rectangle va là où il monte le moins), en essayant plusieurs ordres. */
function ranger(rects) {
  const etageres = rangerEtageres(rects);
  if (etageres) return etageres;
  const ordres = [
    (a, b) => b.h - a.h || b.w - a.w,
    (a, b) => b.w - a.w || b.h - a.h,
    (a, b) => b.w * b.h - a.w * a.h,
  ];
  for (const tri of ordres) {
    const pos = rangerHorizon(rects.map((r, i) => ({ ...r, i })).sort(tri));
    if (pos) return pos;
  }
  return null;
}
function rangerHorizon(ordre) {
  const haut = new Array(TEXTURE).fill(0); // la hauteur déjà prise, colonne par colonne
  const pos = [];
  for (const r of ordre) {
    if (r.w > TEXTURE || r.h > TEXTURE) return null;
    let meilleur = null;
    for (let x = 0; x + r.w <= TEXTURE; x++) {
      let y = 0;
      for (let k = x; k < x + r.w; k++) y = Math.max(y, haut[k]);
      if (y + r.h <= TEXTURE && (!meilleur || y < meilleur[1])) meilleur = [x, y];
    }
    if (!meilleur) return null;
    const [x, y] = meilleur;
    for (let k = x; k < x + r.w; k++) haut[k] = y + r.h;
    pos[r.i] = [x, y];
  }
  return pos;
}
function rangerEtageres(rects) {
  const ordre = rects.map((r, i) => ({ ...r, i })).sort((a, b) => b.h - a.h);
  const pos = [];
  let x = 0;
  let y = 0;
  let haut = 0;
  for (const r of ordre) {
    if (r.w > TEXTURE || r.h > TEXTURE) return null;
    if (x + r.w > TEXTURE) (x = 0), (y += haut), (haut = 0);
    if (y + r.h > TEXTURE) return null;
    pos[r.i] = [x, y];
    x += r.w;
    haut = Math.max(haut, r.h);
  }
  return pos;
}

/** Les parties d'un modèle → une géométrie Horizon (boîtes + texture), à l'échelle 1 ou 2. */
function geometrie(modele) {
  for (const echelle of [1, 2]) {
    const parties = modele.parties.map((p) => {
      const tete = p.os === "tete";
      const pv = p.rot && p.pivot ? p.pivot : [0, tete ? 0 : 12, 0];
      const pivotH = [pv[0], tete ? -pv[1] : 12 - pv[1], -pv[2]];
      let vox = voxelsHorizon(p, pivotH);
      if (echelle === 2) vox = grossir(vox);
      return { p, pivotH, vox };
    });
    // les 21 boîtes réparties entre les parties, selon leur nombre de voxels
    const total = parties.reduce((n, q) => n + q.vox.size, 0) || 1;
    let reste = MAX_BOITES;
    parties.forEach((q, i) => {
      const part = i === parties.length - 1 ? reste : Math.max(1, Math.floor((MAX_BOITES * q.vox.size) / total));
      q.boites = boites(q.vox, Math.max(1, Math.min(part, reste - (parties.length - 1 - i))));
      reste -= q.boites.length;
    });
    const toutes = parties.flatMap((q) => q.boites.map((b) => ({ q, b })));
    const rects = toutes.map(({ b }) => {
      const [w, h, d] = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
      return { w: 2 * (d + w), h: d + h };
    });
    const pos = ranger(rects);
    if (!pos) continue;
    return { echelle, parties, toutes, pos };
  }
  return null;
}

/** La texture : chaque face de boîte montre le premier voxel vu à travers elle. */
function texture(geo) {
  const px = new Uint8Array(TEXTURE * TEXTURE * 4);
  const poser = (x, y, c) => {
    if (!c) return;
    const k = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    px.set([k[0], k[1], k[2], 255], (y * TEXTURE + x) * 4);
  };
  geo.toutes.forEach(({ q, b }, n) => {
    const [u, v] = geo.pos[n];
    const [X0, Y0, Z0, X1, Y1, Z1] = b;
    const [w, h, d] = [X1 - X0, Y1 - Y0, Z1 - Z0];
    const voir = (pts) => {
      for (const [x, y, z] of pts) {
        const c = q.vox.get(`${x},${y},${z}`);
        if (c) return c;
      }
      return null;
    };
    const ligne = (n0, f) => Array.from({ length: n0 }, (_, k) => f(k));
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++) {
        // dessus (y min), le haut de la texture vers l'arrière (+z) ; dessous (y max)
        poser(u + d + i, v + j, voir(ligne(h, (k) => [X0 + i, Y0 + k, Z1 - 1 - j])));
        poser(u + d + w + i, v + j, voir(ligne(h, (k) => [X0 + i, Y1 - 1 - k, Z0 + j])));
      }
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < d; i++) {
        // ouest (x min) : de l'arrière vers l'avant ; est (x max) : de l'avant vers l'arrière
        poser(u + i, v + d + j, voir(ligne(w, (k) => [X0 + k, Y0 + j, Z1 - 1 - i])));
        poser(u + d + w + i, v + d + j, voir(ligne(w, (k) => [X1 - 1 - k, Y0 + j, Z0 + i])));
      }
      for (let i = 0; i < w; i++) {
        // nord (z min, le côté du visage) ; sud (z max, l'arrière), vu de derrière
        poser(u + d + i, v + d + j, voir(ligne(d, (k) => [X0 + i, Y0 + j, Z0 + k])));
        poser(u + 2 * d + w + i, v + d + j, voir(ligne(d, (k) => [X1 - 1 - i, Y0 + j, Z1 - 1 - k])));
      }
    }
  });
  return png.encoder(TEXTURE, TEXTURE, px).toString("base64");
}

/** Identifiant Horizon d'un cosmétique : [a-z0-9_], 64 caractères au plus. */
const idHorizon = (id) => ("sc_" + id.replace(/[^a-z0-9]/g, "_")).slice(0, 64);

/** Les yeux d'un masque écartés de e pixels de chaque côté (e < 0 : resserrés), sur le devant du visage
 *  (z ≥ 4) : un côté glisse vers l'extérieur, une pièce à cheval sur le milieu (le pont des lunettes)
 *  s'allonge d'autant, et un bord collé au bord du visage (x = ±5) n'en bouge pas. */
function ecarterCube([x1, y1, z1, x2, y2, z2, col], e) {
  if (z1 < 4) return [x1, y1, z1, x2, y2, z2, col];
  const g = x2 <= 0 ? (x1 <= -5 ? x1 : Math.max(-5, x1 - e)) : x1 >= 0 ? x1 + e : x1 <= -5 ? x1 : Math.max(-5, x1 - e);
  const d = x1 >= 0 ? (x2 >= 5 ? x2 : Math.min(5, x2 + e)) : x2 <= 0 ? x2 - e : x2 >= 5 ? x2 : Math.min(5, x2 + e);
  return d > g ? [g, y1, z1, d, y2, z2, col] : null;
}

/** Le cosmétique au format d'Horizon (format 1), ou null s'il ne rentre pas dans ses limites. */
function objet(c, modele) {
  if (!modele || !modele.parties || !modele.parties.length) return null;
  // un masque monté ou descendu par le joueur (à la hauteur de ses yeux) : toutes ses boîtes décalées
  if (c.hauteur) modele = { ...modele, parties: modele.parties.map((p) => ({ ...p, cubes: p.cubes.map(([x1, y1, z1, x2, y2, z2, col]) => [x1, y1 + c.hauteur, z1, x2, y2 + c.hauteur, z2, col]) })) };
  // un regard aux yeux écartés (ou resserrés) : chaque côté du visage poussé vers l'extérieur
  if (c.ecart) modele = { ...modele, parties: modele.parties.map((p) => ({ ...p, cubes: p.cubes.map((b) => ecarterCube(b, c.ecart)).filter(Boolean) })) };
  const geo = geometrie(modele);
  if (!geo) return null;
  const s = geo.echelle;
  const tete = modele.parties[0].os === "tete";
  let portee = 0;
  const parts = geo.parties.map((q, i) => {
    const rot = q.p.rot ? [(q.p.rot[0] * 180) / Math.PI, 0, (-q.p.rot[1] * 180) / Math.PI] : [0, 0, 0];
    const cubes = q.boites.map((b) => {
      const n = geo.toutes.findIndex((t) => t.b === b);
      for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) portee = Math.max(portee, Math.hypot(x * s + q.pivotH[0], y * s + q.pivotH[1], z * s + q.pivotH[2]));
      return { origin: [b[0], b[1], b[2]], size: [b[3] - b[0], b[4] - b[1], b[5] - b[2]], uv: geo.pos[n], inflate: 0, mirror: false };
    });
    return { name: `piece_${i}`, pivot: q.pivotH.map((k) => k / s), rotation: rot, cubes, children: [] };
  });
  // par-dessus l'armure : 15 % plus grand autour de l'os, assez pour couvrir le casque et le plastron
  const armure = c.surArmure ? 1.15 : 1;
  // trop loin du pivot de l'os (épées, ailes) : l'objet est un peu réduit
  const reduction = portee * armure > PORTEE ? (PORTEE - 0.5) / (portee * armure) : 1;
  const type = c.type;
  return {
    format: 1,
    id: idHorizon(c.cle || c.id),
    // Horizon ne dessine pas un objet « head » sous un casque : par-dessus l'armure, le chapeau
    // passe sur « shoulder », que rien ne cache (il reste attaché à l'os de la tête)
    slot: type === "chapeau" ? (c.surArmure ? "shoulder" : "head") : type === "masque" ? "torso" : "back",
    bone: tete ? "head" : "body",
    attach: { offset: [0, 0, 0], rotation: [0, 0, 0], scale: Math.round(Math.min(2, s * reduction * armure) * 1000) / 1000 },
    texture: { png: texture(geo) },
    parts,
    animations: [],
  };
}

/** Le service de cosmétiques d'Horizon. `porte(compte)` : les cosmétiques portés (avec leur
 *  modèle chargé). Les objets convertis sont gardés en mémoire. */
function service({ compteParUuid, portes, modeleDe }) {
  const cache = new Map(); // id Horizon → { json, hash }
  const convertir = (c) => {
    const id = idHorizon(c.cle || c.id);
    if (!cache.has(id)) {
      const o = objet(c, modeleDe(c));
      const json = o ? JSON.stringify(o) : null;
      cache.set(id, { json, hash: json ? crypto.createHash("sha256").update(json).digest("hex").slice(0, 16) : null, c });
    }
    return cache.get(id);
  };
  return {
    convertir,
    "POST /v1/worn": async (req, corps) => {
      const joueurs = Array.isArray(corps.players) ? corps.players.slice(0, 64) : [];
      const players = {};
      for (const uuid of joueurs) {
        if (typeof uuid !== "string" || !/^[0-9a-f]{32}$/.test(uuid)) continue;
        const compte = compteParUuid(uuid);
        if (!compte) continue;
        const refs = portes(compte)
          .map(convertir)
          .filter((x) => x.json)
          .map((x) => ({ id: idHorizon(x.c.cle || x.c.id), hash: x.hash }));
        if (refs.length) players[uuid] = refs;
      }
      return { ttl: 120, players, horizon: [] };
    },
    objetParId: (id) => {
      for (const v of cache.values()) if (v.json && idHorizon(v.c.cle || v.c.id) === id) return v.json;
      return null;
    },
  };
}

module.exports = { objet, service, idHorizon };
