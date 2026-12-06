// Le personnage Minecraft en 3D sur le site, sans bibliothèque : des boîtes en CSS 3D dont chaque
// face montre son morceau de texture (skin, cape, élytres). Animations (repos, marche, course,
// vol, accroupi), vues de face, de côté, de dos, rotation à la souris, molette pour zoomer.
// Le chapeau est posé sur le calque de la tête du skin, comme le fait le serveur pour le jeu.
"use strict";

/** Charge une image (null si l'adresse est vide ou l'image illisible). */
function chargerImage(url, essai = 0) {
  return new Promise((ok) => {
    if (!url) return ok(null);
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    // un échec passager (serveur qui redémarre) : un second essai un peu plus tard
    i.onerror = () => (essai < 1 && !url.startsWith("data:") ? setTimeout(() => chargerImage(url, essai + 1).then(ok), 600) : ok(null));
    i.src = url;
  });
}

/** Le skin en 64 × 64 (les anciens 64 × 32 complétés) avec ce qui est porté posé sur ses calques
 *  (le sac à dos sur le corps, le chapeau puis le masque sur la tête) : une adresse data:. */
async function composerSkin(urlSkin, urlChapeau, urlMasque, urlDos, hauteurMasque = 0, ecartMasque = 0) {
  const [skin, chapeau, masque, dos] = await Promise.all([chargerImage(urlSkin || "/steve.png"), chargerImage(urlChapeau), chargerImage(urlMasque), chargerImage(urlDos)]);
  const toile = document.createElement("canvas");
  toile.width = 64;
  toile.height = 64;
  const ctx = toile.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  if (skin) {
    ctx.drawImage(skin, 0, 0);
    if (skin.height === 32) {
      // ancien format : bras et jambe gauches = ceux de droite
      ctx.drawImage(skin, 0, 16, 16, 16, 16, 48, 16, 16);
      ctx.drawImage(skin, 40, 16, 16, 16, 32, 48, 16, 16);
    }
  }
  // les calques sont remplacés là où le sac à dos, le chapeau, puis le masque ont des pixels
  for (const pose of [dos, chapeau, masque]) {
    if (!pose || pose.width !== 64 || pose.height !== 64) continue;
    const dessous = ctx.getImageData(0, 0, 64, 64);
    const t = document.createElement("canvas");
    t.width = 64;
    t.height = 64;
    const c2 = t.getContext("2d");
    c2.drawImage(pose, 0, 0);
    const dessus = c2.getImageData(0, 0, 64, 64);
    // un masque monté ou descendu par le joueur : le tour du calque de la tête décalé d’autant (comme le serveur)
    if (pose === masque && hauteurMasque) {
      const avant = dessus.data.slice();
      for (let x = 32; x < 64; x++)
        for (let y = 8; y < 16; y++) {
          const src = y + hauteurMasque;
          const o = (y * 64 + x) * 4;
          if (src >= 8 && src < 16) dessus.data.set(avant.subarray((src * 64 + x) * 4, (src * 64 + x) * 4 + 4), o);
          else dessus.data.fill(0, o, o + 4);
        }
    }
    // un regard aux yeux écartés : chaque moitié du devant poussée vers l'extérieur (comme le serveur)
    if (pose === masque && ecartMasque) {
      const avant = dessus.data.slice();
      for (let y = 8; y < 16; y++)
        for (let x = 40; x < 48; x++) {
          // la moitié glisse vers l'extérieur ; le pixel du bord se répète (le pont des lunettes s'étire)
          const src = x < 44 ? Math.max(40, Math.min(43, x + ecartMasque)) : Math.max(44, Math.min(47, x - ecartMasque));
          dessus.data.set(avant.subarray((y * 64 + src) * 4, (y * 64 + src) * 4 + 4), (y * 64 + x) * 4);
        }
    }
    for (let i = 0; i < dessus.data.length; i += 4) {
      if (dessus.data[i + 3] > 0) dessous.data.set(dessus.data.subarray(i, i + 4), i);
    }
    ctx.putImageData(dessous, 0, 0);
  }
  return toile.toDataURL();
}

/** Vignette d'un cosmétique dans une toile : la cape de dos, les deux ailes, ou la tête coiffée. */
async function dessinerVignette(toile, c) {
  const ctx = toile.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, toile.width, toile.height);
  if (c.modele && c.type !== "cape") {
    const [m, steve] = await Promise.all([chargerModele(c.modele), chargerImage("/steve.png")]);
    if (m) return dessinerModeleIso(toile, m, steve);
  }
  const image = await chargerImage(c.url);
  if (!image) return;
  const L = toile.width;
  const H = toile.height;
  if (c.type === "cape") {
    const e = Math.min(L / 10, H / 16);
    ctx.drawImage(image, 1, 1, 10, 16, (L - 10 * e) / 2, (H - 16 * e) / 2, 10 * e, 16 * e);
  } else if (c.type === "ailes") {
    // ce qui se porte dans le dos : Steve vu de dos, l'objet posé sur le calque du corps
    const skin = await chargerImage(await composerSkin("/steve.png", null, null, c.url));
    if (!skin) return;
    const e = Math.min(L / 16, H / 22) * 0.95;
    const x0 = (L - 16 * e) / 2;
    const y0 = (H - 22 * e) / 2;
    const morceau = (sx, sy, w, h, dx, dy) => ctx.drawImage(skin, sx, sy, w, h, x0 + dx * e, y0 + dy * e, w * e, h * e);
    morceau(24, 8, 8, 8, 4, 0); // tête (dos)
    morceau(56, 8, 8, 8, 4, 0);
    morceau(12, 20, 4, 2, 8, 20); // le haut des jambes (de dos : la droite du joueur à droite)
    morceau(28, 52, 4, 2, 4, 20);
    morceau(52, 20, 4, 12, 12, 8); // bras
    morceau(44, 52, 4, 12, 0, 8);
    morceau(32, 20, 8, 12, 4, 8); // corps, puis son calque (le sac)
    morceau(32, 36, 8, 12, 4, 8);
    morceau(52, 36, 4, 12, 12, 8);
    morceau(60, 52, 4, 12, 0, 8);
  } else {
    // chapeau ou masque : la tête de Steve en 3D (dessus, devant, côté), coiffée comme en jeu
    const steve = await chargerImage("/steve.png");
    dessinerTeteIso(ctx, L, H, steve, image);
  }
}

/** (Comme le serveur, horizon.js.) Les yeux d'un masque écartés de e pixels de chaque côté (e < 0 : resserrés), sur le devant du visage
 *  (z ≥ 4) : un côté glisse vers l'extérieur, une pièce à cheval sur le milieu (le pont des lunettes)
 *  s'allonge d'autant, et un bord collé au bord du visage (x = ±5) n'en bouge pas. */
function ecarterCube([x1, y1, z1, x2, y2, z2, col], e) {
  if (z1 < 4) return [x1, y1, z1, x2, y2, z2, col];
  const g = x2 <= 0 ? (x1 <= -5 ? x1 : Math.max(-5, x1 - e)) : x1 >= 0 ? x1 + e : x1 <= -5 ? x1 : Math.max(-5, x1 - e);
  const d = x1 >= 0 ? (x2 >= 5 ? x2 : Math.min(5, x2 + e)) : x2 <= 0 ? x2 - e : x2 >= 5 ? x2 : Math.min(5, x2 + e);
  return d > g ? [g, y1, z1, d, y2, z2, col] : null;
}

/** Les modèles 3D des cosmétiques (cubes en relief), chargés une fois par adresse. */
const modelesCharges = new Map();
function chargerModele(url) {
  if (!url) return Promise.resolve(null);
  if (!modelesCharges.has(url)) {
    // un échec (serveur qui redémarre, réseau coupé) n'est pas gardé : on réessaie une fois tout de
    // suite, puis au prochain affichage
    // « …#dy=1 » : un masque monté (ou descendu, dy < 0) par le joueur, à la hauteur de ses yeux
    // « …#dy=1&dx=1 » : et un regard aux yeux écartés (dx > 0) ou resserrés, chaque côté vers l'extérieur
    const [adresse, frag = ""] = url.split("#");
    const reglage = new URLSearchParams(frag);
    const dy = Number(reglage.get("dy")) || 0, dx = Number(reglage.get("dx")) || 0;
    const decaler = (m) => (!m || (!dy && !dx) ? m : { ...m, parties: (m.parties || []).map((p) => ({ ...p, cubes: p.cubes.map(([x1, y1, z1, x2, y2, z2, col]) => (dx ? ecarterCube([x1, y1 + dy, z1, x2, y2 + dy, z2, col], dx) : [x1, y1 + dy, z1, x2, y2 + dy, z2, col])).filter(Boolean) })) });
    const lire = () => fetch(adresse, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then(decaler).catch(() => null);
    const p = lire()
      .then((m) => m || new Promise((ok) => setTimeout(ok, 600)).then(lire))
      .then((m) => {
        if (!m) modelesCharges.delete(url);
        return m;
      });
    modelesCharges.set(url, p);
  }
  return modelesCharges.get(url);
}

/** Une couleur « #rrggbb » éclaircie ou assombrie (k > 1 : plus clair). */
function nuance(hex, k) {
  const c = [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** Vignette 3D d'un modèle : la tête (ou le haut du corps, vu de dos) de Steve et le cosmétique
 *  en cubes, en perspective cavalière, dessinés face par face du plus loin au plus proche. */
function dessinerModeleIso(toile, modele, skin) {
  const ctx = toile.getContext("2d");
  const L = toile.width;
  const H = toile.height;
  const dos = (modele.parties || []).some((p) => p.os === "corps");
  const lacet = ((dos ? 205 : 32) * Math.PI) / 180;
  const tangage = ((dos ? 16 : 24) * Math.PI) / 180;
  const cam = [Math.sin(lacet) * Math.cos(tangage), Math.sin(tangage), Math.cos(lacet) * Math.cos(tangage)];
  const projeter = ([x, y, z]) => {
    const x1 = x * Math.cos(lacet) - z * Math.sin(lacet);
    const z1 = x * Math.sin(lacet) + z * Math.cos(lacet);
    return [x1, -(y * Math.cos(tangage) - z1 * Math.sin(tangage)), z1 * Math.cos(tangage) + y * Math.sin(tangage)];
  };
  const faces = [];
  // une boîte : ses 6 faces (coin haut gauche, direction u, direction v, normale, largeur, hauteur)
  const boite = ([x1, y1, z1], [x2, y2, z2], tourner, quoi) => {
    const t = (p) => (tourner ? tourner(p) : p);
    const defs = [
      ["devant", [x1, y2, z2], [x2, y2, z2], [x1, y1, z2], [0, 0, 1]],
      ["dos", [x2, y2, z1], [x1, y2, z1], [x2, y1, z1], [0, 0, -1]],
      ["droite", [x1, y2, z1], [x1, y2, z2], [x1, y1, z1], [-1, 0, 0]],
      ["gauche", [x2, y2, z2], [x2, y2, z1], [x2, y1, z2], [1, 0, 0]],
      ["dessus", [x1, y2, z1], [x2, y2, z1], [x1, y2, z2], [0, 1, 0]],
      ["dessous", [x1, y1, z2], [x2, y1, z2], [x1, y1, z1], [0, -1, 0]],
    ];
    for (const [nom, a, b, c, n] of defs) {
      const [A, B, C, N0] = [t(a), t(b), t(c), t([n[0] + a[0], n[1] + a[1], n[2] + a[2]])];
      const N = [N0[0] - A[0], N0[1] - A[1], N0[2] - A[2]];
      if (N[0] * cam[0] + N[1] * cam[1] + N[2] * cam[2] <= 0.001) continue;
      // chaque face est découpée en carrés d'un pixel : trier de petits carrés du plus loin au plus
      // proche ne se trompe pas, alors qu'une grande face peut passer devant ce qui la cache
      const nu = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])));
      const nv = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])));
      const P = (fu, fv) => projeter([0, 1, 2].map((k) => A[k] + (B[k] - A[k]) * fu + (C[k] - A[k]) * fv));
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const [pa, pb, pc, pd] = [P(i / nu, j / nv), P((i + 1) / nu, j / nv), P(i / nu, (j + 1) / nv), P((i + 1) / nu, (j + 1) / nv)];
          faces.push({ nom, pa, pb, pc, pd, prof: (pa[2] + pb[2] + pc[2] + pd[2]) / 4, quoi, part: [i / nu, j / nv, 1 / nu, 1 / nv], bas: Math.min(y1, y2) });
        }
    }
  };
  // Steve : la tête (et le corps et les bras pour un objet de dos)
  const S = (u, v, w, h) => ({ skin: [u, v, w, h] });
  const TETE = { devant: S(8, 8, 8, 8), dos: S(24, 8, 8, 8), droite: S(0, 8, 8, 8), gauche: S(16, 8, 8, 8), dessus: S(8, 0, 8, 8), dessous: S(16, 0, 8, 8) };
  if (dos) {
    boite([-4, 12, -4], [4, 20, 4], null, { faces: TETE });
    boite([-4, 0, -2], [4, 12, 2], null, { faces: { devant: S(20, 20, 8, 12), dos: S(32, 20, 8, 12), droite: S(16, 20, 4, 12), gauche: S(28, 20, 4, 12), dessus: S(20, 16, 8, 4), dessous: S(28, 16, 8, 4) } });
    boite([-8, 0, -2], [-4, 12, 2], null, { faces: { devant: S(44, 20, 4, 12), dos: S(52, 20, 4, 12), droite: S(40, 20, 4, 12), gauche: S(48, 20, 4, 12), dessus: S(44, 16, 4, 4), dessous: S(48, 16, 4, 4) } });
    boite([4, 0, -2], [8, 12, 2], null, { faces: { devant: S(36, 52, 4, 12), dos: S(44, 52, 4, 12), droite: S(32, 52, 4, 12), gauche: S(40, 52, 4, 12), dessus: S(36, 48, 4, 4), dessous: S(40, 48, 4, 4) } });
  } else boite([-4, 0, -4], [4, 8, 4], null, { faces: TETE });
  for (const p of modele.parties || []) {
    let tourner = null;
    if (p.rot) {
      const [px, py, pz] = p.pivot || [0, 0, 0];
      const [a, b] = p.rot;
      tourner = ([x, y, z]) => {
        let [dx, dy, dz] = [x - px, y - py, z - pz];
        [dy, dz] = [dy * Math.cos(a) - dz * Math.sin(a), dy * Math.sin(a) + dz * Math.cos(a)];
        [dx, dy] = [dx * Math.cos(b) - dy * Math.sin(b), dx * Math.sin(b) + dy * Math.cos(b)];
        return [dx + px, dy + py, dz + pz];
      };
    }
    for (const [x1, y1, z1, x2, y2, z2, c] of p.cubes) boite([x1, y1, z1], [x2, y2, z2], tourner, { couleur: c });
  }
  // cadrage : tout tient dans la toile ; sur la tête, on cadre la tête et ce qui l'entoure (une longue
  // crinière qui descend dans le dos sort par le bas, plutôt que de rendre la tête minuscule)
  let [mx, Mx, my, My] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const f of dos ? faces : faces.filter((f) => f.bas >= -6)) for (const q of [f.pa, f.pb, f.pc, f.pd]) [mx, Mx, my, My] = [Math.min(mx, q[0]), Math.max(Mx, q[0]), Math.min(my, q[1]), Math.max(My, q[1])];
  const k = Math.min((L * 0.9) / (Mx - mx), (H * 0.9) / (My - my));
  const ox = L / 2 - ((mx + Mx) / 2) * k;
  const oy = H / 2 - ((my + My) / 2) * k;
  const ecran = (q) => [ox + q[0] * k, oy + q[1] * k];
  const ombre = { devant: 1, dos: 0.86, droite: 0.78, gauche: 0.78, dessus: 1.14, dessous: 0.62 };
  faces.sort((a, b) => a.prof - b.prof);
  ctx.save();
  for (const f of faces) {
    const [A, B, C, D] = [f.pa, f.pb, f.pc, f.pd].map(ecran);
    if (f.quoi.faces) {
      const s = f.quoi.faces[f.nom].skin;
      if (!skin) continue;
      const [u0, v0, w0, h0] = s;
      const [fu, fv, du, dv] = f.part;
      const [u, v, w, h] = [u0 + fu * w0, v0 + fv * h0, du * w0, dv * h0];
      ctx.setTransform((B[0] - A[0]) / w, (B[1] - A[1]) / w, (C[0] - A[0]) / h, (C[1] - A[1]) / h, A[0], A[1]);
      ctx.drawImage(skin, u, v, w, h, 0, 0, w + 0.05, h + 0.05);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(0, 0, 20, ${(1 - Math.min(1, ombre[f.nom])) * 0.9})`;
    } else ctx.fillStyle = nuance(f.quoi.couleur, ombre[f.nom]);
    ctx.beginPath();
    ctx.moveTo(...A);
    ctx.lineTo(...B);
    ctx.lineTo(...D);
    ctx.lineTo(...C);
    ctx.closePath();
    if (!f.quoi.faces || ombre[f.nom] < 1) ctx.fill();
    // un fin liseré évite les joints visibles entre les cubes
    if (!f.quoi.faces) {
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Une copie de l'image, assombrie (côté) ou éclaircie (dessus), pour donner du relief. */
function teinte(image, couleur) {
  const t = document.createElement("canvas");
  t.width = image.width;
  t.height = image.height;
  const c = t.getContext("2d");
  c.drawImage(image, 0, 0);
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = couleur;
  c.fillRect(0, 0, t.width, t.height);
  return t;
}

/** Tête en perspective isométrique : le skin (`base`) puis le calque de la tête (`calque`, un peu
 *  plus grand, comme le chapeau du jeu). Devant à gauche, côté gauche du joueur à droite. */
function dessinerTeteIso(ctx, L, H, base, calque) {
  const c = Math.cos(Math.PI / 6);
  const s = Math.sin(Math.PI / 6);
  const k = Math.min(L / (16 * c), H / 16) * 0.82; // un pixel de texture
  // centre de la tête à l'écran, puis le coin avant gauche du haut (devant, en haut à gauche)
  const cx = L / 2;
  const cy = H / 2 + k * 0.3;
  const cube = (img, k2, [fx, fy], [gx, gy], [tx, ty]) => {
    const P0 = [cx - 8 * c * k2, cy - 4 * k2 + 4 * s * k2 - 4 * s * k2];
    // devant : u vers le bas à droite, v vers le bas
    ctx.setTransform(k2 * c, k2 * s, 0, k2, P0[0], P0[1] - 0 * k2);
    ctx.drawImage(img.normal, fx, fy, 8, 8, 0, 0, 8, 8);
    // côté : part du coin avant droit, u vers le haut à droite
    const P1 = [P0[0] + 8 * c * k2, P0[1] + 8 * s * k2];
    ctx.setTransform(k2 * c, -k2 * s, 0, k2, P1[0], P1[1]);
    ctx.drawImage(img.sombre, gx, gy, 8, 8, 0, 0, 8, 8);
    // dessus : origine au coin arrière gauche, v vers l'avant
    const P2 = [P0[0] + 8 * c * k2, P0[1] - 8 * s * k2];
    ctx.setTransform(k2 * c, k2 * s, -k2 * c, k2 * s, P2[0], P2[1]);
    ctx.drawImage(img.clair, tx, ty, 8, 8, 0, 0, 8, 8);
  };
  const variantes = (img) => ({ normal: img, sombre: teinte(img, "rgba(0, 0, 20, 0.28)"), clair: teinte(img, "rgba(255, 255, 255, 0.08)") });
  ctx.save();
  if (base) cube(variantes(base), k, [8, 8], [16, 8], [8, 0]);
  if (calque) cube(variantes(calque), k * 1.125, [40, 8], [48, 8], [40, 0]);
  ctx.restore();
}

class Personnage3D {
  /** conteneur : l'élément où le personnage est dessiné (sa taille décide de l'échelle). */
  constructor(conteneur, { echelle = 9 } = {}) {
    this.S = echelle;
    this.conteneur = conteneur;
    this.lacet = -25; // rotation autour de l'axe vertical (degrés)
    this.tangage = -8;
    this.zoom = 1;
    this.tourne = false;
    this.anim = "repos";
    this.elytres = false; // plus d'élytres dans les aperçus : la cape reste visible
    this.t0 = performance.now();
    this.textures = { skin: null, cape: null, ailes: null };
    this.fin = false;

    conteneur.classList.add("studio3d");
    this.scene = document.createElement("div");
    this.scene.className = "scene3d";
    this.camera = document.createElement("div");
    this.camera.className = "camera3d";
    this.racine = document.createElement("div");
    this.racine.className = "piece3d";
    this.camera.append(this.racine);
    this.scene.append(this.camera);
    conteneur.append(this.scene);

    // la souris : tourner en glissant, zoomer à la molette
    let glisse = null;
    this.scene.addEventListener("pointerdown", (ev) => {
      glisse = { x: ev.clientX, y: ev.clientY, lacet: this.lacet, tangage: this.tangage };
      this.scene.setPointerCapture(ev.pointerId);
      this.scene.classList.add("glisse");
    });
    this.scene.addEventListener("pointermove", (ev) => {
      if (!glisse) return;
      this.lacet = glisse.lacet + (ev.clientX - glisse.x) * 0.6;
      this.tangage = Math.max(-60, Math.min(60, glisse.tangage - (ev.clientY - glisse.y) * 0.4));
    });
    const fin = () => {
      glisse = null;
      this.scene.classList.remove("glisse");
    };
    this.scene.addEventListener("pointerup", fin);
    this.scene.addEventListener("pointercancel", fin);
    this.scene.addEventListener(
      "wheel",
      (ev) => {
        ev.preventDefault();
        this.zoom = Math.max(0.6, Math.min(2.2, this.zoom * (ev.deltaY < 0 ? 1.08 : 1 / 1.08)));
      },
      { passive: false }
    );
    this.construire();
    const boucle = (t) => {
      if (this.conteneur.isConnected) this.animer(t);
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
  }

  // ───── Construction ─────

  /** Une face de boîte : taille fw × fh pixels de texture, prise en (fu, fv). */
  face(texture, fu, fv, fw, fh, transform) {
    const S = this.S;
    const f = document.createElement("div");
    f.className = "face3d";
    f.style.width = fw * S + "px";
    f.style.height = fh * S + "px";
    f.style.transform = transform;
    f.dataset.tex = texture.nom;
    f.style.backgroundSize = `${texture.L * S}px ${texture.H * S}px`;
    f.style.backgroundPosition = `${-fu * S}px ${-fv * S}px`;
    return f;
  }

  /** Une boîte de Minecraft : coin (x0, y0, z0), taille (w, h, d), texture en (u, v). Le devant
   *  regarde +z ; « gonfle » agrandit la boîte (calques du skin) sans changer sa texture. */
  boite(parent, texture, [x0, y0, z0], [w, h, d], [u, v], gonfle = 0) {
    const S = this.S;
    const b = document.createElement("div");
    b.className = "boite3d";
    let t = `translate3d(${x0 * S}px, ${y0 * S}px, ${z0 * S}px)`;
    if (gonfle) {
      t += ` translate3d(${(w / 2) * S}px, ${(h / 2) * S}px, ${(d / 2) * S}px)`;
      t += ` scale3d(${(w + gonfle * 2) / w}, ${(h + gonfle * 2) / h}, ${(d + gonfle * 2) / d})`;
      t += ` translate3d(${(-w / 2) * S}px, ${(-h / 2) * S}px, ${(-d / 2) * S}px)`;
    }
    b.style.transform = t;
    b.append(
      this.face(texture, u + d, v + d, w, h, `translate3d(0, 0, ${d * S}px)`), // devant
      this.face(texture, u + 2 * d + w, v + d, w, h, `translate3d(${w * S}px, 0, 0) rotateY(180deg)`), // dos
      this.face(texture, u, v + d, d, h, `rotateY(-90deg)`), // côté droit du joueur (x = 0)
      this.face(texture, u + d + w, v + d, d, h, `translate3d(${w * S}px, 0, ${d * S}px) rotateY(90deg)`), // côté gauche
      this.face(texture, u + d, v, w, d, `rotateX(90deg)`), // dessus
      this.face(texture, u + d + w, v, w, d, `translate3d(0, ${h * S}px, ${d * S}px) rotateX(-90deg)`) // dessous
    );
    parent.append(b);
    return b;
  }

  /** Un membre : un point de rotation (pivot) et ses boîtes. */
  membre(parent, [px, py, pz]) {
    const m = document.createElement("div");
    m.className = "piece3d";
    m.pivot = [px, py, pz];
    parent.append(m);
    return m;
  }

  construire() {
    this.racine.replaceChildren();
    this.modeles = this.modeles || [];
    const skin = { nom: "skin", L: 64, H: 64 };
    const cape = { nom: "cape", L: 64, H: 32 };
    const bras = this.fin ? 3 : 4;
    const R = this.racine;
    this.parties = {};
    const P = this.parties;
    P.tete = this.membre(R, [0, 0, 0]);
    this.boite(P.tete, skin, [-4, -8, -4], [8, 8, 8], [0, 0]);
    this.boite(P.tete, skin, [-4, -8, -4], [8, 8, 8], [32, 0], 0.5);
    P.corps = this.membre(R, [0, 0, 0]);
    this.boite(P.corps, skin, [-4, 0, -2], [8, 12, 4], [16, 16]);
    this.boite(P.corps, skin, [-4, 0, -2], [8, 12, 4], [16, 32], 0.25);
    // bras droit (côté x négatif, à gauche quand le joueur nous regarde)
    P.brasD = this.membre(R, [-5, 2, 0]);
    this.boite(P.brasD, skin, [-(bras - 1), -2, -2], [bras, 12, 4], [40, 16]);
    this.boite(P.brasD, skin, [-(bras - 1), -2, -2], [bras, 12, 4], [40, 32], 0.25);
    P.brasG = this.membre(R, [5, 2, 0]);
    this.boite(P.brasG, skin, [-1, -2, -2], [bras, 12, 4], [32, 48]);
    this.boite(P.brasG, skin, [-1, -2, -2], [bras, 12, 4], [48, 48], 0.25);
    P.jambeD = this.membre(R, [-1.9, 12, 0]);
    this.boite(P.jambeD, skin, [-2, 0, -2], [4, 12, 4], [0, 16]);
    this.boite(P.jambeD, skin, [-2, 0, -2], [4, 12, 4], [0, 32], 0.25);
    P.jambeG = this.membre(R, [1.9, 12, 0]);
    this.boite(P.jambeG, skin, [-2, 0, -2], [4, 12, 4], [16, 48]);
    this.boite(P.jambeG, skin, [-2, 0, -2], [4, 12, 4], [0, 48], 0.25);
    // cape : derrière le dos ; sa face « devant » est la face extérieure (tournée vers l'arrière)
    P.cape = this.membre(R, [0, 0, -2]);
    const retournee = document.createElement("div");
    retournee.className = "piece3d";
    retournee.style.transform = "rotateY(180deg)";
    P.cape.append(retournee);
    this.boite(retournee, cape, [-5, 0, 0], [10, 16, 1], [0, 0]);
    // ailes : deux grands panneaux en haut du dos (dessin de la face extérieure des élytres)
    P.aileG = this.membre(R, [1, 1, -2.6]);
    P.aileD = this.membre(R, [-1, 1, -2.6]);
    for (const [aile, sens] of [[P.aileG, 1], [P.aileD, -1]]) {
      const panneau = document.createElement("div");
      panneau.className = "piece3d";
      panneau.style.transform = sens < 0 ? "scale3d(-1, 1, 1)" : "";
      // retournée : le bout de l'aile (u = 0 de la texture) va au bout du panneau, le dos contre le dos
      const f = this.face({ nom: "ailes", L: 64, H: 32 }, 24, 2, 10, 20, `translate3d(${10 * this.S}px, 0, 0) scale3d(-1, 1, 1)`);
      f.classList.add("aile3d");
      panneau.append(f);
      aile.append(panneau);
    }
    this.appliquerTextures();
    this.poserModeles();
  }

  /** Les cosmétiques en 3D : chaque cube du modèle, accroché à la tête ou au corps (il suit ses
   *  mouvements). Repère du modèle : y vers le haut depuis le cou (tête) ou la taille (corps). */
  poserModeles() {
    for (const ancien of this.racine.querySelectorAll(".cos3d")) ancien.remove();
    const S = this.S;
    for (const m of this.modeles) {
      for (const partie of m.parties || []) {
        const tete = partie.os === "tete";
        const parent = tete ? this.parties.tete : this.parties.corps;
        const versY = (y) => (tete ? -y : 12 - y);
        const groupe = document.createElement("div");
        groupe.className = "piece3d cos3d";
        if (partie.rot) {
          const [px, py, pz] = partie.pivot || [0, 0, 0];
          const [incline, roulis] = partie.rot;
          groupe.style.transform = `translate3d(${px * S}px, ${versY(py) * S}px, ${pz * S}px) rotateZ(${-roulis}rad) rotateX(${-incline}rad) translate3d(${-px * S}px, ${-versY(py) * S}px, ${-pz * S}px)`;
        }
        for (const [x1, y1, z1, x2, y2, z2, c] of partie.cubes) this.cube(groupe, [x1, versY(y2), z1], [x2 - x1, y2 - y1, z2 - z1], c);
        parent.append(groupe);
      }
    }
  }

  /** Un cube de couleur (ombré : dessus clair, côtés plus sombres). */
  cube(parent, [x0, y0, z0], [w, h, d], c) {
    const S = this.S;
    const b = document.createElement("div");
    b.className = "boite3d";
    b.style.transform = `translate3d(${x0 * S}px, ${y0 * S}px, ${z0 * S}px)`;
    const face = (fw, fh, transform, k) => {
      const f = document.createElement("div");
      f.className = "cface3d";
      f.style.width = fw * S + 0.4 + "px";
      f.style.height = fh * S + 0.4 + "px";
      f.style.transform = transform;
      f.style.background = nuance(c, k);
      return f;
    };
    b.append(
      face(w, h, `translate3d(0, 0, ${d * S}px)`, 1),
      face(w, h, `translate3d(${w * S}px, 0, 0) rotateY(180deg)`, 0.86),
      face(d, h, `rotateY(-90deg)`, 0.78),
      face(d, h, `translate3d(${w * S}px, 0, ${d * S}px) rotateY(90deg)`, 0.78),
      face(w, d, `rotateX(90deg)`, 1.14),
      face(w, d, `translate3d(0, ${h * S}px, ${d * S}px) rotateX(-90deg)`, 0.62)
    );
    parent.append(b);
  }

  appliquerTextures() {
    for (const f of this.racine.querySelectorAll(".face3d")) {
      const url = this.textures[f.dataset.tex];
      f.style.backgroundImage = url ? `url("${url}")` : "none";
    }
    this.parties.cape.style.display = this.textures.cape ? "" : "none";
    const ailes = !!this.textures.ailes && this.elytres;
    this.parties.aileG.style.display = this.parties.aileD.style.display = ailes ? "" : "none";
    if (ailes) this.parties.cape.style.display = "none"; // comme en jeu : les élytres remplacent la cape
  }

  // ───── Ce qu'on montre ─────

  /** { skin, fin, cape, ailes (élytres), chapeau, masque, dos, modeles } : des adresses (null : rien) ;
   *  « modeles » : les modèles 3D des cosmétiques portés (ils remplacent leur dessin sur le skin). */
  async definir({ skin = null, fin = false, cape = null, ailes = null, chapeau = null, masque = null, dos = null, modeles = [] } = {}) {
    const jeton = (this.jeton = (this.jeton || 0) + 1);
    const [composee, ...charges] = await Promise.all([composerSkin(skin, chapeau, masque, dos), ...modeles.map(chargerModele)]);
    if (jeton !== this.jeton) return; // une demande plus récente est arrivée entre-temps
    // les modèles ont changé si leurs adresses ont changé (deux styles de couleur ont souvent un
    // modèle de même taille : comparer leur longueur ratait le changement)
    const cle = modeles.filter(Boolean).join("|");
    const changes = cle !== this.cleModeles;
    this.cleModeles = cle;
    this.modeles = charges.filter(Boolean);
    const finChange = !!fin !== this.fin;
    this.fin = !!fin;
    this.textures = { skin: composee, cape, ailes };
    if (finChange) this.construire();
    else {
      this.appliquerTextures();
      if (changes) this.poserModeles();
    }
  }

  vue(nom) {
    this.tourne = false;
    this.lacet = { face: 0, cote: 90, dos: 180 }[nom] ?? -25;
    this.tangage = -6;
  }

  reinitialiser() {
    this.tourne = false;
    this.lacet = -25;
    this.tangage = -8;
    this.zoom = 1;
    this.anim = "repos";
  }

  montrerElytres(oui) {
    this.elytres = oui;
    this.appliquerTextures();
  }

  // ───── Animation ─────

  poser(m, rx = 0, ry = 0, rz = 0, [dx, dy, dz] = [0, 0, 0]) {
    const S = this.S;
    const [px, py, pz] = m.pivot;
    m.style.transform = `translate3d(${(px + dx) * S}px, ${(py + dy) * S}px, ${(pz + dz) * S}px) rotateZ(${rz}deg) rotateY(${ry}deg) rotateX(${rx}deg)`;
  }

  animer(maintenant) {
    const t = (maintenant - this.t0) / 1000;
    const P = this.parties;
    if (this.tourne) this.lacet += 0.35;
    const S = this.S;
    this.camera.style.transform = `scale(${this.zoom}) rotateX(${this.tangage}deg) rotateY(${this.lacet}deg)`;
    // valeurs par défaut : debout
    let corps = 0;
    let tete = Math.sin(t * 0.9) * 2;
    let bD = 0, bG = 0, jD = 0, jG = 0;
    let bDz = 3 + Math.sin(t * 1.3) * 2;
    let bGz = -bDz;
    let cape = -6 - Math.sin(t * 1.1) * 2;
    let penche = 0;
    let ailesOuvertes = 0.1;
    let decJambes = [0, 0, 0];
    let decHaut = [0, 0, 0];
    if (this.anim === "marche") {
      const a = Math.sin(t * 5) * 32;
      bD = a; bG = -a; jD = -a; jG = a;
      cape = -14 - Math.abs(Math.sin(t * 5)) * 6;
    } else if (this.anim === "course") {
      const a = Math.sin(t * 9) * 62;
      bD = a; bG = -a; jD = -a; jG = a;
      penche = -9;
      cape = -38 - Math.sin(t * 9) * 6;
    } else if (this.anim === "vol") {
      penche = -32;
      bD = bG = 12;
      bDz = 8; bGz = -8;
      jD = jG = 6;
      tete = 16;
      cape = -70;
      ailesOuvertes = 0.9 + Math.sin(t * 2.2) * 0.1;
    } else if (this.anim === "accroupi") {
      corps = -28;
      bD = bG = -22 + Math.sin(t * 1.3) * 2;
      decJambes = [0, -2.6, -4];
      decHaut = [0, 1, 0];
      tete = 0;
      cape = -30;
    }
    // inclinaison de tout le personnage (vol, course) autour des hanches
    this.racine.style.transform = `translate3d(0, ${-8 * S}px, 0) translate3d(0, ${12 * S}px, 0) rotateX(${penche}deg) translate3d(0, ${-12 * S}px, 0)`;
    this.poser(P.tete, tete, 0, 0, decHaut);
    this.poser(P.corps, corps, 0, 0, decHaut);
    this.poser(P.brasD, bD, 0, bDz, decHaut);
    this.poser(P.brasG, bG, 0, bGz, decHaut);
    this.poser(P.jambeD, jD, 0, 0, decJambes);
    this.poser(P.jambeG, jG, 0, 0, decJambes);
    this.poser(P.cape, cape + corps, 0, 0, decHaut);
    // ailes : repliées le long du dos (repos) ou grandes ouvertes (vol)
    const ouverture = 55 - ailesOuvertes * 48;
    const recul = 18 + ailesOuvertes * 14;
    this.poser(P.aileG, corps * 0.8, recul, ouverture, decHaut);
    this.poser(P.aileD, corps * 0.8, -recul, -ouverture, decHaut);
  }
}

window.Personnage3D = Personnage3D;
window.dessinerVignette = dessinerVignette;
