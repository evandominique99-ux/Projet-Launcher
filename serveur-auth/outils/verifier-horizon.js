// Vérifie que chaque cosmétique converti pour Horizon respecte ses limites (docs/cosmetics.md
// d'Horizon : 512 sommets = 21 boîtes, 16 parties, texture 64 × 64, UV dans la texture, portée
// de 24 px, échelle 0..2). Lancer : node outils/verifier-horizon.js ; avec --ecrire, les objets
// sont aussi écrits dans cosmetiques/horizon/ (pour essayer avec HORIZON_COSMETICS_LOCAL).
"use strict";

const fs = require("fs");
const path = require("path");
const { objet } = require("../horizon");

const DOSSIER = process.env.DOSSIER_COSMETIQUES || path.join(__dirname, "..", "cosmetiques");
const catalogue = JSON.parse(fs.readFileSync(path.join(DOSSIER, "catalogue.json"), "utf8"));
const sortie = path.join(DOSSIER, "horizon");
const ecrire = process.argv.includes("--ecrire");
if (ecrire) fs.mkdirSync(sortie, { recursive: true });

let ok = 0;
const erreurs = [];
const echelles = { 1: 0, 2: 0 };
// chaque cosmétique dans chacun de ses styles (« <id>--<style> », le premier est « <id> »)
const aVerifier = catalogue.filter((x) => x.modele).flatMap((c) => (c.styles && c.styles.length ? c.styles.map((s, i) => ({ ...c, cle: i === 0 ? c.id : `${c.id}--${s.id}` })) : [{ ...c, cle: c.id }]));
for (const c of aVerifier) {
  const modele = JSON.parse(fs.readFileSync(path.join(DOSSIER, "modeles", c.cle + ".json"), "utf8"));
  const o = objet(c, modele);
  if (!o) {
    erreurs.push(`${c.cle} : ne rentre pas dans les limites`);
    continue;
  }
  const pb = [];
  const cubes = o.parts.flatMap((p) => p.cubes);
  if (cubes.length * 24 > 512) pb.push(`${cubes.length} boîtes`);
  if (o.parts.length > 16) pb.push(`${o.parts.length} parties`);
  if (!/^[a-z0-9_]{1,64}$/.test(o.id)) pb.push("id");
  if (!(o.attach.scale > 0 && o.attach.scale <= 2)) pb.push("échelle " + o.attach.scale);
  for (const k of cubes) {
    const [w, h, d] = k.size;
    if (k.uv[0] + 2 * (d + w) > 64 || k.uv[1] + d + h > 64) pb.push("UV hors texture");
    if (w <= 0 || h <= 0 || d <= 0) pb.push("taille nulle");
  }
  // portée : coins des boîtes depuis le pivot de l'os, après l'échelle
  let portee = 0;
  for (const p of o.parts)
    for (const k of p.cubes)
      for (const dx of [0, k.size[0]]) for (const dy of [0, k.size[1]]) for (const dz of [0, k.size[2]]) portee = Math.max(portee, Math.hypot(p.pivot[0] + k.origin[0] + dx, p.pivot[1] + k.origin[1] + dy, p.pivot[2] + k.origin[2] + dz) * o.attach.scale);
  if (portee > 24) pb.push(`portée ${portee.toFixed(1)}`);
  if (pb.length) erreurs.push(`${c.cle} : ${[...new Set(pb)].join(", ")}`);
  else {
    ok++;
    echelles[o.attach.scale > 1.5 ? 2 : 1]++;
    if (ecrire) fs.writeFileSync(path.join(sortie, o.id + ".json"), JSON.stringify(o));
  }
}
console.log(`${ok} cosmétiques et styles prêts pour Horizon (${echelles[1]} en pleine résolution, ${echelles[2]} en voxels de 2 px)`);
if (erreurs.length) console.log(erreurs.join("\n"));
