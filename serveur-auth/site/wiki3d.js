/* Wiki SparnaCraft : les blocs et objets des mods en 3D.
   Un modèle est une liste de boîtes (unités : 1/16 de bloc, comme les modèles de Minecraft) aux
   textures en pixels générées ici. Une caméra orthographique les dessine sur une toile 2D, carré
   par carré, du plus loin au plus proche. Pas de WebGL : des dizaines de vignettes coexistent sans
   limite de contextes. Des « pièces » peuvent tourner sur leur axe (engrenages, hélices, roues).
   Rendu « à la Minecraft » : chaque face a un contour d'un pixel plus sombre, le dessus est clair,
   les côtés plus sombres, les textures ont des biseaux, des rivets et du grain. */
(function () {
  "use strict";

  // ───────────── couleurs et bruit ─────────────
  const hache = (x, y, g) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(g | 0, 1103515245);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const rvb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const fois = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const tx = (t) => (t == null ? () => null : typeof t === "string" ? T.bruit(t) : t);

  // Une texture : (u, v, largeur, hauteur, face) → [r, v, b, alpha?, lumineux?] ou null (trou).
  const T = {
    uni: (hex) => { const c = rvb(hex); return () => c; },
    bruit: (hex, amp = 0.12, g = 1) => { const c = rvb(hex); return (u, v, w, h, f) => fois(c, 1 + (hache(u, v, g + f * 17) - 0.5) * 2 * amp); },
    /** du métal : biseau clair en haut à gauche, sombre en bas à droite, reflets en diagonale */
    metal: (hex, g = 2) => {
      const c = rvb(hex);
      return (u, v, w, h, f) => {
        let k = 1 + (hache(u, v, g + f * 7) - 0.5) * 0.1;
        if (u === 0 || v === 0) k *= 1.28;
        else if (u === w - 1 || v === h - 1) k *= 0.66;
        else if ((u + v) % 7 === 0 && w > 3) k *= 1.1;
        return fois(c, k);
      };
    },
    planches: (hex, g = 3, sens = "h") => {
      const c = rvb(hex);
      return (u, v, w, h, f) => {
        const [a, b] = sens === "h" ? [u, v] : [v, u];
        let k = 1 + (hache(a >> 1, b, g + f) - 0.5) * 0.2;
        if (b % 4 === 3) k *= 0.62;
        else if (a === ((b >> 2) * 5 + 3) % Math.max(1, sens === "h" ? w : h)) k *= 0.72;
        else if (hache(a, b, g + 9) > 0.93) k *= 0.8;
        return fois(c, k);
      };
    },
    /** de la pierre : grain fort et quelques taches sombres */
    pierre: (hex, g = 4) => {
      const c = rvb(hex);
      return (u, v, w, h, f) => {
        const n = hache(u, v, g + f * 5);
        let k = 1 + (n - 0.5) * 0.28;
        if (hache(u >> 1, v >> 1, g + f) > 0.86) k *= 0.78;
        return fois(c, k);
      };
    },
    cadre: (bord, centre, ep = 2) => {
      const b = tx(bord), c = tx(centre);
      return (u, v, w, h, f) => (u < ep || v < ep || u >= w - ep || v >= h - ep ? b : c)(u, v, w, h, f);
    },
    /** un casing de Create : cadre de métal biseauté, rivets aux coins, bois en planches dedans */
    casing: (metalHex, boisHex, rivetHex) => {
      const m = rvb(metalHex), bo = T.planches(boisHex, 5, "v"), ri = rvb(rivetHex || metalHex);
      return (u, v, w, h, f) => {
        const e = Math.max(2, Math.round(Math.min(w, h) / 6));
        const dansCadre = u < e || v < e || u >= w - e || v >= h - e;
        if (dansCadre) {
          if ((u === 1 || u === w - 2) && (v === 1 || v === h - 2) && w > 6) return fois(ri, 1.35);
          let k = 1 + (hache(u, v, 31 + f) - 0.5) * 0.1;
          if (u === 0 || v === 0) k *= 1.25;
          else if (u === w - 1 || v === h - 1) k *= 0.6;
          else if (u === e - 1 || v === e - 1) k *= 0.82;
          else if (u === w - e || v === h - e) k *= 1.1;
          return fois(m, k);
        }
        const c = bo(u - e, v - e, w - 2 * e, h - 2 * e, f);
        return u === e || v === e ? fois(c, 0.62) : c;
      };
    },
    minerai: (pierre, minerai, g = 5) => {
      const p = T.pierre(pierre, g), m = rvb(minerai);
      return (u, v, w, h, f) => {
        const dans = (a, b) => hache(a >> 1, b >> 1, g + f * 3) > 0.72 && hache(a, b, g + f) > 0.25;
        if (!dans(u, v)) return dans(u, v + 1) || dans(u - 1, v) ? fois(p(u, v, w, h, f), 0.7) : p(u, v, w, h, f);
        const k = dans(u, v - 1) ? 1 : 1.3;
        return fois(m, k * (1 + (hache(u, v, g + 7) - 0.5) * 0.18));
      };
    },
    grille: (barre, fond, pas = 3) => {
      const b = tx(barre), c = tx(fond);
      return (u, v, w, h, f) => (u % pas === 0 || v % pas === 0 || u === w - 1 || v === h - 1 ? b : c)(u, v, w, h, f);
    },
    rayures: (a, b, pas = 2) => {
      const A = tx(a), B = tx(b);
      return (u, v, w, h, f) => ((u + v) % (pas * 2) < pas ? A : B)(u, v, w, h, f);
    },
    lignes: (a, b, pas = 2, sens = "v") => {
      const A = tx(a), B = tx(b);
      return (u, v, w, h, f) => (((sens === "v" ? v : u) % (pas * 2)) < pas ? A : B)(u, v, w, h, f);
    },
    verre: (hex, alpha = 0.3) => {
      const c = rvb(hex);
      return (u, v, w, h) => (u === 0 || v === 0 || u === w - 1 || v === h - 1 ? fois(c, 1.1) : (u + 2 === v || u + 3 === v) && u < w / 2 ? [255, 255, 255, 0.55] : [...c, alpha]);
    },
    lueur: (hex, amp = 0.14) => { const c = rvb(hex); return (u, v, w, h, f) => [...fois(c, 1 + (hache(u, v, 9 + f) - 0.5) * 2 * amp), 1, true]; },
    cadran: (fond, aiguille, bord) => {
      const F = rvb(fond), A = rvb(aiguille), Bo = tx(bord);
      return (u, v, w, h, f) => {
        const x = u + 0.5 - w / 2, y = v + 0.5 - h / 2, r = Math.hypot(x, y);
        if (r > w / 2 - 0.6) return Bo(u, v, w, h, f);
        if (x * 0.7 - y * 0.7 > -0.5 && Math.abs(x * 0.7 + y * 0.7) < 0.75) return A;
        if (Math.abs(r - (w / 2 - 1.6)) < 0.5 && (Math.round(Math.atan2(y, x) * 4) % 2 === 0)) return fois(F, 0.55);
        return r < 1 ? A : F;
      };
    },
    face: (fond, yeux) => {
      const F = tx(fond), Y = rvb(yeux);
      return (u, v, w, h, f) => (v >= h * 0.35 && v < h * 0.55 && (Math.abs(u - w * 0.3) < w * 0.11 || Math.abs(u - w * 0.7) < w * 0.11) ? Y : F(u, v, w, h, f));
    },
    /** un trou rond sombre au centre d'une texture (sortie d'arbre, ouverture) */
    trou: (fond, rayon = 0.28, sombre = "#16161c") => {
      const F = tx(fond), S = rvb(sombre);
      return (u, v, w, h, f) => {
        const d = Math.hypot(u + 0.5 - w / 2, v + 0.5 - h / 2) / Math.min(w, h);
        if (d < rayon) return d > rayon - 0.08 ? fois(S, 1.8) : S;
        return F(u, v, w, h, f);
      };
    },
    /** un symbole simple dessiné en pixels sur une face (flèche, croix, éclair) */
    motif: (fond, motif, hex) => {
      const F = tx(fond), M = rvb(hex);
      const dessins = {
        fleche: (x, y) => (Math.abs(x) < 0.12 && y > -0.1 && y < 0.35) || (y <= 0 && y > -0.35 && Math.abs(x) < 0.35 + y),
        croix: (x, y) => Math.abs(x) < 0.09 || Math.abs(y) < 0.09,
        anneau: (x, y) => Math.abs(Math.hypot(x, y) - 0.25) < 0.07,
        point: (x, y) => Math.hypot(x, y) < 0.14,
        barres: (x, y) => Math.abs(y) < 0.3 && (Math.abs(x + 0.2) < 0.06 || Math.abs(x) < 0.06 || Math.abs(x - 0.2) < 0.06),
      };
      return (u, v, w, h, f) => (dessins[motif]((u + 0.5) / w - 0.5, (v + 0.5) / h - 0.5) ? M : F(u, v, w, h, f));
    },
  };

  // ───────────── boîtes ─────────────
  // B(coin1, coin2, texture, opérations) ; texture = fonction pour toutes les faces, ou objet
  // { haut, bas, cotes, avant (+z), arriere (−z), droite (+x), gauche (−x), tout }.
  const B = (d, f, t, ops = [], o = {}) => ({ d, f, t, ops, ...o });
  const choisirTex = (t, cle) => {
    if (typeof t === "function" || typeof t === "string") return tx(t);
    const cote = ["avant", "arriere", "droite", "gauche"].includes(cle);
    return tx(t[cle] || (cle === "haut" || cle === "bas" ? t.dessus : null) || (cote ? t.cotes : null) || t.tout || "#ff00ff");
  };
  const deplacer = (boites, v) => boites.map((b) => ({ ...b, ops: [...b.ops, ["t", v]] }));
  const tourner = (boites, axe, deg, pivot = [8, 8, 8]) => boites.map((b) => ({ ...b, ops: [...b.ops, [axe, deg, pivot]] }));
  const echelle = (boites, k, c = [8, 0, 8]) => boites.map((b) => ({ ...b, d: b.d.map((x, i) => c[i] + (x - c[i]) * k), f: b.f.map((x, i) => c[i] + (x - c[i]) * k) }));

  function rot(p, axe, a, piv) {
    const c = Math.cos(a), s = Math.sin(a);
    let [x, y, z] = [p[0] - piv[0], p[1] - piv[1], p[2] - piv[2]];
    if (axe === "x") [y, z] = [y * c - z * s, y * s + z * c];
    else if (axe === "y") [x, z] = [x * c + z * s, -x * s + z * c];
    else [x, y] = [x * c - y * s, x * s + y * c];
    return [x + piv[0], y + piv[1], z + piv[2]];
  }
  const appliquer = (p, ops) => {
    for (const [o, a, b] of ops) p = o === "t" ? [p[0] + a[0], p[1] + a[1], p[2] + a[2]] : rot(p, o, (a * Math.PI) / 180, b);
    return p;
  };

  /** Compile une pièce : ses faces, chacune découpée en carrés d'un pixel de texture. */
  function compilerBoites(boites) {
    const faces = [];
    const zero = [0, 0, 0];
    for (const b of boites) {
      const [x1, y1, z1] = b.d, [x2, y2, z2] = b.f;
      const defs = [
        ["avant", [x1, y2, z2], [x2, y2, z2], [x1, y1, z2], [0, 0, 1]],
        ["arriere", [x2, y2, z1], [x1, y2, z1], [x2, y1, z1], [0, 0, -1]],
        ["droite", [x2, y2, z2], [x2, y2, z1], [x2, y1, z2], [1, 0, 0]],
        ["gauche", [x1, y2, z1], [x1, y2, z2], [x1, y1, z1], [-1, 0, 0]],
        ["haut", [x1, y2, z1], [x2, y2, z1], [x1, y2, z2], [0, 1, 0]],
        ["bas", [x1, y1, z2], [x2, y1, z2], [x1, y1, z1], [0, -1, 0]],
      ];
      defs.forEach(([cle, a, bb, c, n], fi) => {
        const nu = Math.max(1, Math.min(32, Math.round(Math.hypot(bb[0] - a[0], bb[1] - a[1], bb[2] - a[2]))));
        const nv = Math.max(1, Math.min(32, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]))));
        const t = choisirTex(b.t, cle);
        const cols = [];
        // contour d'un pixel plus sombre : c'est lui qui donne le relief « pixel art » (sauf verre et lueurs)
        const contour = b.contour !== false && nu >= 3 && nv >= 3;
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            let col = t(i, j, nu, nv, fi);
            if (col && contour && !col[4] && (col[3] === undefined || col[3] >= 1) && (i === 0 || j === 0 || i === nu - 1 || j === nv - 1)) col = fois(col, 0.8);
            cols.push(col);
          }
        const ops = b.ops;
        const rots = ops.filter((o) => o[0] !== "t").map(([o, d]) => [o, d, zero]);
        const N0 = appliquer(zero, rots), N1 = appliquer(n, rots);
        faces.push({ A: appliquer(a, ops), B: appliquer(bb, ops), C: appliquer(c, ops), n: [N1[0] - N0[0], N1[1] - N0[1], N1[2] - N0[2]], nu, nv, cols });
      });
    }
    return faces;
  }

  const cache = new Map();
  /** Compile un modèle : tableau de boîtes, ou { pieces: [{ boites, tourne: [axe, vitesse, pivot, phase] }], lacet, tangage }. */
  function compiler(id) {
    if (cache.has(id)) return cache.get(id);
    const brut = typeof id === "string" ? MODELES[id] || MODELES.inconnu : id;
    const def = typeof brut === "function" ? brut() : brut;
    const pieces = (Array.isArray(def) ? [{ boites: def }] : def.pieces).map((p) => ({ faces: compilerBoites(p.boites), tourne: p.tourne || null }));
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const p of pieces)
      for (const f of p.faces)
        for (const q of [f.A, f.B, f.C, [f.B[0] + f.C[0] - f.A[0], f.B[1] + f.C[1] - f.A[1], f.B[2] + f.C[2] - f.A[2]]])
          for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], q[k]); mx[k] = Math.max(mx[k], q[k]); }
    const centre = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    let rayon = 1;
    for (const p of pieces) for (const f of p.faces) for (const q of [f.A, f.B, f.C]) rayon = Math.max(rayon, Math.hypot(q[0] - centre[0], q[1] - centre[1], q[2] - centre[2]));
    const m = { pieces, centre, rayon, lacet: def.lacet, tangage: def.tangage, zoom: def.zoom, anime: pieces.some((p) => p.tourne) };
    if (typeof id === "string") cache.set(id, m);
    return m;
  }

  // lumière dans le repère de la caméra, réglée comme Minecraft : le dessus clair, l'avant un peu
  // moins, le côté droit nettement plus sombre
  const LUM = (() => { const l = [-0.3, 0.85, 0.43]; const n = Math.hypot(...l); return l.map((x) => x / n); })();

  /** Dessine le modèle compilé `m` dans ctx (L × H pixels), vu sous l'angle (lacet, tangage), au temps t. */
  function dessiner(ctx, m, L, H, lacet, tangage, t = 0, zoom = 1) {
    const [cx, cy, cz] = m.centre;
    const k = ((Math.min(L, H) * 0.5) / m.rayon) * 0.92 * zoom * (m.zoom || 1);
    const cl = Math.cos(lacet), sl = Math.sin(lacet), ct = Math.cos(tangage), st = Math.sin(tangage);
    const carres = [];
    for (const p of m.pieces) {
      let aller = (q) => q, allerN = (n) => n;
      if (p.tourne) {
        const [axe, vit, piv = m.centre, phase = 0] = p.tourne;
        const a = t * vit + phase;
        aller = (q) => rot(q, axe, a, piv);
        allerN = (n) => rot(n, axe, a, [0, 0, 0]);
      }
      const vue = (q0) => {
        const q = aller(q0);
        const x = q[0] - cx, y = q[1] - cy, z = q[2] - cz;
        const x1 = x * cl - z * sl, z1 = x * sl + z * cl;
        return [L / 2 + x1 * k, H / 2 - (y * ct - z1 * st) * k, y * st + z1 * ct];
      };
      for (const f of p.faces) {
        const n0 = allerN(f.n);
        const nx = n0[0] * cl - n0[2] * sl, nz1 = n0[0] * sl + n0[2] * cl;
        const ny = n0[1] * ct - nz1 * st, nz = n0[1] * st + nz1 * ct;
        if (nz <= 0.002) continue;
        const d = nx * LUM[0] + ny * LUM[1] + nz * LUM[2];
        const lum = Math.max(0.4, Math.min(1.08, 0.6 + 0.48 * d));
        const A = vue(f.A), Bv = vue(f.B), C = vue(f.C);
        const du = [(Bv[0] - A[0]) / f.nu, (Bv[1] - A[1]) / f.nu, (Bv[2] - A[2]) / f.nu];
        const dv = [(C[0] - A[0]) / f.nv, (C[1] - A[1]) / f.nv, (C[2] - A[2]) / f.nv];
        const forme = { du, dv };
        for (let j = 0; j < f.nv; j++)
          for (let i = 0; i < f.nu; i++) {
            const c = f.cols[j * f.nu + i];
            if (!c) continue;
            const l = c[4] ? 1.08 : lum;
            const a = c[3] === undefined ? 1 : c[3];
            carres.push({
              x: A[0] + du[0] * i + dv[0] * j,
              y: A[1] + du[1] * i + dv[1] * j,
              p: A[2] + du[2] * (i + 0.5) + dv[2] * (j + 0.5) + (a < 1 ? 0.01 : 0),
              c: `rgba(${Math.min(255, c[0] * l) | 0},${Math.min(255, c[1] * l) | 0},${Math.min(255, c[2] * l) | 0},${a})`,
              o: a >= 1,
              forme,
            });
          }
      }
    }
    carres.sort((a, b) => a.p - b.p);
    ctx.lineJoin = "round";
    for (const q of carres) {
      const { du, dv } = q.forme;
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x + du[0], q.y + du[1]);
      ctx.lineTo(q.x + du[0] + dv[0], q.y + du[1] + dv[1]);
      ctx.lineTo(q.x + dv[0], q.y + dv[1]);
      ctx.closePath();
      ctx.fillStyle = q.c;
      ctx.fill();
      if (q.o) {
        // un fin liseré de la même couleur cache les joints entre les carrés
        ctx.strokeStyle = q.c;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }
  }

  /** Une petite icône (image PNG) d'un modèle, gardée en mémoire : pour les grilles de recettes. */
  const icones = new Map();
  function icone(id, taille = 72) {
    const cle = id + "@" + taille;
    if (!icones.has(cle)) {
      const t = document.createElement("canvas");
      t.width = t.height = taille;
      const m = compiler(id);
      dessiner(t.getContext("2d"), m, taille, taille, m.lacet ?? 0.62, m.tangage ?? 0.5, 0.4, 1.02);
      icones.set(cle, t.toDataURL());
    }
    return icones.get(cle);
  }

  // ───────────── vues animées ─────────────
  const actives = new Set();
  let derniere = 0;
  function boucle(ms) {
    const dt = Math.min(0.05, (ms - (derniere || ms)) / 1000);
    derniere = ms;
    for (const v of [...actives]) if (!v.pas(dt)) actives.delete(v);
    if (actives.size) requestAnimationFrame(boucle);
    else derniere = 0;
  }
  const reveiller = (v) => {
    const vide = !actives.size;
    actives.add(v);
    if (vide) requestAnimationFrame(boucle);
  };
  const calmeOk = () => (typeof calme === "function" ? calme() : matchMedia("(prefers-reduced-motion: reduce)").matches);

  class Vue {
    /** o : { lacet, tangage, auto (tourne tout seul), glisser (la souris fait tourner), zoom, osciller } */
    constructor(toile, modele, o = {}) {
      this.toile = toile;
      this.ctx = toile.getContext("2d");
      this.m = compiler(modele);
      this.base = o.lacet ?? this.m.lacet ?? 0.62;
      this.lacet = this.base;
      this.tangage = o.tangage ?? this.m.tangage ?? 0.5;
      this.zoom = o.zoom || 1;
      this.t = 0;
      this.auto = !!o.auto;
      this.osciller = !!o.osciller;
      this.tbase = this.tangage;
      this.decal = [0, 0];
      this.survole = false;
      this.vitesse = 0;
      this.mesurer();
      if (o.glisser) this.glisser();
      if ((this.auto || this.osciller) && !calmeOk()) reveiller(this);
      else this.dessiner();
    }
    /** Change de modèle (fiche détaillée : une seule vue pour tous les objets). */
    changer(modele, o = {}) {
      this.m = compiler(modele);
      this.base = o.lacet ?? this.m.lacet ?? 0.62;
      this.lacet = this.base;
      this.tangage = this.tbase = o.tangage ?? this.m.tangage ?? 0.5;
      this.t = 0;
      this.elan = 0;
      this.mesurer();
      this.relancer();
    }
    relancer() {
      this.auto = true;
      this.mesurer();
      if (calmeOk()) this.dessiner();
      else reveiller(this);
    }
    mesurer() {
      const r = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(this.toile.clientWidth * r)), h = Math.max(1, Math.round(this.toile.clientHeight * r));
      if (this.toile.width !== w || this.toile.height !== h) { this.toile.width = w; this.toile.height = h; }
    }
    dessiner() {
      const { width: L, height: H } = this.toile;
      this.ctx.clearRect(0, 0, L, H);
      dessiner(this.ctx, this.m, L, H, this.lacet, this.tangage, this.t, this.zoom);
    }
    /** Survol d'une vignette : elle tourne, ses pièces s'animent ; puis elle revient à sa pose. */
    survoler(oui) {
      this.survole = oui;
      if (!calmeOk()) reveiller(this);
    }
    pas(dt) {
      if (!this.toile.isConnected) return false;
      if (this.tenu) { this.dessiner(); return true; }
      if (this.osciller) {
        // scène d'en-tête : les pièces tournent, la caméra se balance et suit la souris en douceur
        this.t += dt;
        this.dx = (this.dx || 0) + (this.decal[0] - (this.dx || 0)) * Math.min(1, dt * 3);
        this.dy = (this.dy || 0) + (this.decal[1] - (this.dy || 0)) * Math.min(1, dt * 3);
        this.lacet = this.base + Math.sin(this.t * 0.35) * 0.3 + this.dx;
        this.tangage = this.tbase + Math.sin(this.t * 0.27) * 0.06 + this.dy;
        this.dessiner();
        return true;
      }
      const cible = this.auto || this.survole ? 0.9 : 0;
      this.vitesse += (cible - this.vitesse) * Math.min(1, dt * 4);
      this.lacet += (this.vitesse + (this.elan || 0)) * dt;
      if (this.elan) { this.elan *= Math.pow(0.04, dt); if (Math.abs(this.elan) < 0.02) this.elan = 0; }
      if (this.auto || this.survole || this.m.anime) this.t += dt * (this.auto || this.survole ? 1 : Math.max(0, this.vitesse));
      if (!this.auto && !this.survole && this.vitesse < 0.05 && !this.elan) {
        // retour en douceur à la pose de départ, par le plus court chemin
        const tour = Math.PI * 2;
        const d = ((((this.base - this.lacet) % tour) + tour + Math.PI) % tour) - Math.PI;
        this.lacet += d * Math.min(1, dt * 6);
        if (Math.abs(d) < 0.002) { this.lacet = this.base; this.dessiner(); return false; }
      }
      this.dessiner();
      return true;
    }
    glisser() {
      const t = this.toile;
      t.style.touchAction = "none";
      t.addEventListener("pointerdown", (e) => {
        this.tenu = { x: e.clientX, y: e.clientY, l: this.lacet, g: this.tangage };
        this.elan = 0;
        t.setPointerCapture(e.pointerId);
        t.classList.add("tenu");
        reveiller(this);
      });
      t.addEventListener("pointermove", (e) => {
        if (!this.tenu) return;
        const avant = this.lacet;
        this.lacet = this.tenu.l + (e.clientX - this.tenu.x) * 0.012;
        this.tangage = Math.max(-0.35, Math.min(1.35, this.tenu.g + (e.clientY - this.tenu.y) * 0.01));
        const ms = performance.now();
        this.derVit = (this.lacet - avant) / Math.max(0.008, (ms - (this.derMs || ms)) / 1000);
        this.derMs = ms;
      });
      const lacher = () => {
        if (!this.tenu) return;
        this.tenu = null;
        this.elan = Math.max(-8, Math.min(8, this.derVit || 0)) * 0.5;
        this.derVit = 0;
        t.classList.remove("tenu");
        reveiller(this);
      };
      t.addEventListener("pointerup", lacher);
      t.addEventListener("pointercancel", lacher);
    }
    arreter() { this.auto = false; this.osciller = false; this.survole = false; actives.delete(this); }
  }

  window.WIKI3D = { Vue, compiler, dessiner, icone, T, B, tourner, deplacer, echelle, MODELES: null };
  const MODELES = {};
  window.WIKI3D.modeles = MODELES;
})();
