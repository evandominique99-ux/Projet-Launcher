/* Site SparnaCraft : les coffres en 3D (moteur du wiki, wiki3d.js). Cinq vrais coffres, un par rareté,
   chacun plus travaillé que le précédent :
     commun      le coffre de chêne : planches claires, cerclages de fer, couvercle bombé
     rare        le coffre de l'aéronaute : noyer, acier bleu riveté, poignées, serrure à gemme
     épique      le coffre arcanique : bois d'améthyste, coins renforcés, runes qui brillent, cristaux
     légendaire  le coffre royal : plaqué d'or, pieds griffus, couronne et grosse gemme
     mythique    le coffre de la forge céleste (Create) : laiton et obsidienne, engrenages qui tournent
                 sur les côtés, cœur de lumière, cristaux en orbite
   Le couvercle est une « pièce » qui pivote sur sa charnière (arrière du dessus) : on règle son angle
   sans recompiler le modèle. Fournit les icônes, les vues tournantes et la scène d'ouverture. */
"use strict";
(() => {
  if (!window.WIKI3D) return;
  const { T, B } = WIKI3D;
  const M = WIKI3D.modeles;
  const RARETES = ["commun", "rare", "epique", "legendaire", "mythique"];

  /** Chaque coffre : ses matières, sa lueur, ses ornements, et la force de son ouverture. */
  const STYLES = {
    commun: {
      niveau: 0, bois: "#b07a45", boisCouv: "#a06c3a", metal: "#a3abb5", metalF: "#646b74", rivet: "#d7dde4",
      dedans: "#3a2614", lueurDedans: false, serrure: "#d8dee6",
      couleurs: ["#e6d2b0", "#c9a77a", "#ffffff"], secousse: 2, duree: 0.6,
    },
    rare: {
      niveau: 1, bois: "#6b4a2e", boisCouv: "#5e4027", metal: "#4f8dea", metalF: "#2f5fb3", rivet: "#d6e6ff",
      gemme: "#9fd0ff", dedans: "#7fb8ff", lueurDedans: true, poignees: true, coinsCouv: true, pieds: true,
      couleurs: ["#5d9cff", "#bfe0ff", "#ffffff"], secousse: 3, duree: 1.0,
    },
    epique: {
      niveau: 2, bois: "#4a3270", boisCouv: "#3e2a5c", metal: "#a46cf0", metalF: "#6c3cc0", rivet: "#efdcff",
      gemme: "#f0dcff", dedans: "#c68cff", lueurDedans: true, runes: "#e0b8ff", poignees: true, coins: true, coinsCouv: true, pieds: true, crete: true,
      orbite: ["#d9b3ff", "#9e7bff", "#f0dcff"],
      couleurs: ["#b57bff", "#f0dcff", "#7fa6ff"], secousse: 4, duree: 1.4,
    },
    legendaire: {
      niveau: 3, bois: "#7a2a22", boisCouv: "#6a2019", metal: "#f2c14e", metalF: "#b07d18", rivet: "#fff1b8",
      gemme: "#ff8a3d", dedans: "#ffd76a", lueurDedans: true, poignees: true, coins: true, coinsCouv: true, griffes: true, couronne: true, gemmesCoins: "#ff5c3d",
      couleurs: ["#ffd76a", "#fff3c2", "#ff9a3d"], secousse: 5, duree: 1.9,
    },
    mythique: {
      niveau: 4, casing: true, cadre: "#353c5e", bois: "#2a2140", boisCouv: "#241c38", metal: "#d9a441", metalF: "#8a5e1c", rivet: "#ffe6a8",
      gemme: "#ffffff", dedans: "#ff9ac0", lueurDedans: true, poignees: true, coins: true, coinsCouv: true, griffes: true, couronne: true,
      gemmesCoins: "#9ef0ff", coeur: "#ff7ab8", engrenages: true,
      cristaux: ["#ff8ac8", "#c9a7ff", "#9ef0ff"],
      couleurs: ["#ff5c8a", "#ffd1e3", "#c9a7ff", "#9ef0ff"], secousse: 7, duree: 2.6,
    },
  };
  /** La charnière du couvercle : l'arête arrière du dessus du corps. */
  const CHARNIERE = [8, 10, 2];
  /** Les étages du couvercle bombé : [bas, haut, retrait à l'avant et à l'arrière]. */
  const ETAGES = [[10, 11.6, 0], [11.6, 12.7, 0.45], [12.7, 13.5, 1.4], [13.5, 14, 3]];

  /** Un engrenage de Create sur le côté (axe x) : un moyeu, une couronne et huit dents. */
  function engrenage(x1, x2, cy, cz, r, metal, sombre) {
    const b = [
      B([x1, cy - r * 0.72, cz - r * 0.72], [x2, cy + r * 0.72, cz + r * 0.72], metal),
      B([x1, cy - r * 0.72, cz - r * 0.72], [x2, cy + r * 0.72, cz + r * 0.72], metal, [["x", 45, [x1, cy, cz]]]),
      B([x1 - 0.15, cy - r * 0.3, cz - r * 0.3], [x2 + 0.15, cy + r * 0.3, cz + r * 0.3], sombre),
    ];
    for (let i = 0; i < 8; i++) b.push(B([x1 + 0.1, cy + r * 0.78, cz - 0.55], [x2 - 0.1, cy + r * 1.12, cz + 0.55], metal, [["x", i * 45 + 22.5, [x1, cy, cz]]]));
    return b;
  }

  function modele(rarete, ouverture = 0) {
    const s = STYLES[rarete] || STYLES.commun;
    // la forge céleste : un caisson de Create, cadre d’obsidienne bleu nuit et rivets de laiton
    const matiere = s.casing ? T.casing(s.cadre, s.bois, s.metal) : T.planches(s.bois, 7, "h");
    const matCouv = s.casing ? T.casing(s.cadre, s.boisCouv, s.metal) : T.planches(s.boisCouv, 8, "h");
    const metal = T.metal(s.metal);
    const metalF = T.metal(s.metalF);
    const rivet = T.uni(s.rivet);
    const dedans = s.lueurDedans ? T.lueur(s.dedans, 0.18) : T.bruit(s.dedans, 0.1);
    const gemme = s.gemme ? T.lueur(s.gemme, 0.12) : null;

    // ── le corps : la caisse, son socle, ses cerclages rivetés, sa serrure
    const corps = [
      B([1, 0, 2], [15, 10, 14], { tout: matiere, haut: dedans }),
      B([0.8, -0.05, 1.8], [15.2, 1.2, 14.2], metalF), // le socle
      B([0.8, 8.9, 1.8], [15.2, 10, 14.2], metalF), // le rebord sous le couvercle
    ];
    for (const x0 of [3, 11]) {
      corps.push(B([x0, 1.2, 1.85], [x0 + 2, 8.9, 14.15], metal));
      for (const y of [2.6, 7.2]) corps.push(B([x0 + 0.7, y, 14.15], [x0 + 1.3, y + 0.6, 14.4], rivet, [], { contour: false }));
    }
    if (s.coins)
      for (const [x, z] of [[0.6, 1.6], [13.9, 1.6], [0.6, 12.9], [13.9, 12.9]]) {
        corps.push(B([x, 0, z], [x + 1.5, 10, z + 1.5], metal));
        if (z > 10) corps.push(B([x + 0.45, 4.5, z + 1.5], [x + 1.05, 5.1, z + 1.7], rivet, [], { contour: false }));
      }
    if (s.pieds) for (const [x, z] of [[1.4, 2.4], [13.2, 2.4], [1.4, 12.2], [13.2, 12.2]]) corps.push(B([x, -1.1, z], [x + 1.4, 0, z + 1.4], metalF));
    if (s.griffes)
      for (const [x, z] of [[0.4, 1.4], [13.6, 1.4], [0.4, 12.6], [13.6, 12.6]]) {
        corps.push(B([x, -1.6, z], [x + 2, -0.2, z + 2], metal));
        corps.push(B([x + 0.5, -2.1, z + 0.5], [x + 1.5, -1.5, z + 1.5], metalF));
      }
    if (s.poignees)
      for (const [x1, x2] of [[0.1, 0.8], [15.2, 15.9]]) {
        corps.push(B([x1, 6.2, 6.6], [x2, 6.8, 9.4], metalF), B([x1, 5, 6.6], [x2, 6.8, 7.2], metalF), B([x1, 5, 8.8], [x2, 6.8, 9.4], metalF));
      }
    // la serrure : la plaque, son trou, et la gemme des coffres rares
    corps.push(B([6.3, 5.6, 14], [9.7, 8.9, 14.8], T.metal(s.serrure || s.metal)));
    corps.push(B([7.6, 6.2, 14.8], [8.4, 7.6, 14.95], T.uni("#16161c")));
    if (gemme) corps.push(B([7.1, 7.8, 14.8], [8.9, 8.7, 15.25], gemme, [], { contour: false }));
    if (s.runes)
      for (const [x, y] of [[2, 3], [2, 6], [14, 3], [14, 6]]) corps.push(B([x - 0.55, y, 14.05], [x + 0.55, y + 1.8, 14.3], T.lueur(s.runes, 0.1), [], { contour: false }));
    if (s.runes)
      for (const [xs, z] of [[0.95, 5], [0.95, 9], [15.05, 5], [15.05, 9]]) corps.push(B([xs - 0.2, 2.8, z - 0.5], [xs + 0.2, 6.8, z + 0.5], T.lueur(s.runes, 0.1), [], { contour: false }));
    // le cœur de lumière de la forge céleste, derrière une vitre, au milieu de la façade
    if (s.coeur) {
      corps.push(B([4.6, 2, 13.9], [11.4, 5, 14.6], metalF));
      corps.push(B([5.2, 2.5, 14.5], [10.8, 4.5, 14.75], T.lueur(s.coeur, 0.2), [], { contour: false }));
    }

    // ── le couvercle bombé : ses étages, ses cerclages, ses ornements ; il pivote sur sa charnière
    const couvercle = [];
    for (const [y1, y2, r] of ETAGES) couvercle.push(B([1, y1, 2 + r], [15, y2, 14 - r], { tout: matCouv, bas: dedans }));
    for (const x0 of [3, 11])
      for (const [y1, y2, r] of ETAGES) couvercle.push(B([x0, y1, 1.85 + r], [x0 + 2, y2 + 0.15, 14.15 - r], metal));
    if (s.coinsCouv) for (const x of [0.75, 13.75]) for (const [y1, y2, r] of ETAGES) couvercle.push(B([x, y1, 1.75 + r], [x + 1.5, y2 + 0.1, 14.25 - r], metalF));
    // le moraillon, qui descend sur la serrure
    couvercle.push(B([6.8, 9.2, 14.05], [9.2, 11.8, 14.9], T.metal(s.serrure || s.metal)));
    if (gemme) couvercle.push(B([7.4, 10.1, 14.85], [8.6, 11.2, 15.3], gemme, [], { contour: false }));
    if (s.crete) couvercle.push(B([6.5, 14, 4.5], [9.5, 14.7, 11.5], metal), B([7.3, 14.7, 7.3], [8.7, 15.6, 8.7], T.lueur(s.gemme, 0.12), [["y", 45, [8, 15, 8]]], { contour: false }));
    if (s.couronne) {
      // la couronne sur le dessus : un anneau, quatre pointes, et la grosse gemme au milieu
      couvercle.push(B([5.5, 14, 5.5], [10.5, 14.8, 10.5], metal));
      for (const [x, z] of [[5.5, 5.5], [9.7, 5.5], [5.5, 9.7], [9.7, 9.7]]) couvercle.push(B([x, 14.8, z], [x + 0.8, 16.2, z + 0.8], metal), B([x + 0.1, 16.2, z + 0.1], [x + 0.7, 16.8, z + 0.7], T.lueur(s.gemmesCoins || s.gemme, 0.1), [], { contour: false }));
      couvercle.push(B([7, 14.8, 7], [9, 16.6, 9], T.lueur(s.gemme, 0.12), [["y", 45, [8, 15.7, 8]]], { contour: false }));
    }
    if (s.gemmesCoins) for (const x of [1.2, 14.1]) couvercle.push(B([x, 10.6, 14.2], [x + 0.7, 11.3, 14.55], T.lueur(s.gemmesCoins, 0.1), [], { contour: false }));

    const pieces = [
      { boites: corps },
      { boites: couvercle, tourne: ["x", 0, CHARNIERE, -ouverture], couvercle: true },
    ];
    // les engrenages de la forge céleste : un de chaque côté, qui tournent en sens contraires
    if (s.engrenages) {
      pieces.push({ boites: engrenage(-0.6, 0.6, 5.2, 8, 2.8, metal, metalF), tourne: ["x", 1.4, [0, 5.2, 8]] });
      pieces.push({ boites: engrenage(15.4, 16.6, 5.2, 8, 2.8, metal, metalF), tourne: ["x", -1.4, [16, 5.2, 8]] });
    }
    // les petits cristaux qui flottent au-dessus du coffre arcanique
    if (s.orbite)
      pieces.push({
        boites: s.orbite.map((c, i) => {
          const a = (i / s.orbite.length) * Math.PI * 2;
          const x = 8 + Math.cos(a) * 6.5, z = 8 + Math.sin(a) * 6.5, y = 17 + (i % 2);
          return B([x - 0.6, y, z - 0.6], [x + 0.6, y + 1.6, z + 0.6], T.lueur(c, 0.15), [["y", 45, [x, y, z]]], { contour: false });
        }),
        tourne: ["y", 0.7, [8, 8, 8]],
      });
    // les grands cristaux qui gravitent autour du coffre mythique
    if (s.cristaux)
      pieces.push({
        boites: s.cristaux.map((c, i) => {
          const a = (i / s.cristaux.length) * Math.PI * 2;
          const x = 8 + Math.cos(a) * 10.5, z = 8 + Math.sin(a) * 10.5, y = 11 + (i % 2) * 2;
          return B([x - 1, y, z - 1], [x + 1, y + 3.4, z + 1], T.lueur(c, 0.15), [["y", 45, [x, y, z]], ["z", 12, [x, y, z]]], { contour: false });
        }),
        tourne: ["y", 0.9, [8, 8, 8]],
      });
    return { pieces, lacet: 0.62, tangage: 0.42 };
  }

  // les modèles fixes : fermé, et entrouvert (au survol)
  for (const r of RARETES) {
    M["coffre-" + r] = modele(r, 0);
    M["coffre-" + r + "-ouvert"] = modele(r, 0.55);
  }

  /** L'icône d'un coffre (image PNG, gardée en mémoire). */
  const icone = (rarete, taille = 96) => WIKI3D.icone("coffre-" + (STYLES[rarete] ? rarete : "commun"), taille);

  /** Une vue qui tourne doucement, s'entrouvre au survol et anime ses engrenages et cristaux. */
  function vue(toile, rarete, o = {}) {
    const v = new WIKI3D.Vue(toile, "coffre-" + rarete, { zoom: o.zoom || 1, auto: !!o.auto });
    const hote = o.survol || toile;
    hote.addEventListener("pointerenter", () => { v.changer("coffre-" + rarete + "-ouvert"); v.survoler(true); });
    hote.addEventListener("pointerleave", () => { v.changer("coffre-" + rarete); v.auto = !!o.auto; v.survoler(false); });
    return v;
  }

  // ───────────── la scène d'ouverture ─────────────
  const borne = (k) => Math.min(1, Math.max(0, k));
  const doux = (k) => 1 - Math.pow(1 - borne(k), 3);
  const lisse = (k) => { k = borne(k); return k * k * (3 - 2 * k); };
  /** Un ressort : dépasse un peu sa cible, puis s'y pose. */
  const ressort = (k) => (k >= 1 ? 1 : 1 - Math.cos(k * Math.PI * 2.6) * Math.exp(-k * 5.5));
  const calmeOk = () => (typeof calme === "function" ? calme() : false);

  /**
   * Joue l'ouverture dans `toile` (le coffre) et `fx` (la lumière et les particules). Plus le coffre
   * est rare, plus c'est grand :
   *   commun      il tombe, rebondit, tremble un peu, le couvercle saute
   *   rare        + une onde de choc et une colonne de lumière bleue
   *   épique      + il s'élève en tremblant, des rayons tournent derrière lui
   *   légendaire  + il fait un tour sur lui-même dans les airs, éclair blanc, pluie d'or
   *   mythique    + deux tours, ses engrenages s'emballent, trois ondes, trois gerbes, éclair
   * `auMoment(nom)` est appelé à « choc » (il touche le sol), « ouvre » (le couvercle saute) et
   * « fin ». Renvoie { passer, arreter }.
   */
  function ouverture(toile, fx, rarete, auMoment = () => {}, o = {}) {
    // o.coups : le joueur force la serrure. La tension ne monte qu'à chaque clic (coup()), et le
    // couvercle ne saute qu'au dernier ; entre deux clics, le coffre attend en tremblant.
    const coups = calmeOk() ? 0 : o.coups || 0; // sans animation : ouvert tout de suite
    let faits = 0, kc = 0, impulsion = 0;
    const s = STYLES[rarete] || STYLES.commun;
    const N = s.niveau;
    const m = WIKI3D.compiler(modele(rarete, 0));
    const lid = m.pieces[1];
    const ctx = toile.getContext("2d"), cfx = fx.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const taille = () => {
      for (const c of [toile, fx]) {
        const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      }
    };
    taille();
    // les étapes (secondes) : chute, rebond, montée en tension, ouverture
    const CHUTE = 0.7, POSE = CHUTE + 0.35, TREMBLE = POSE + s.duree, OUVRE = TREMBLE + 0.9 + N * 0.15;
    const TOURS = N >= 4 ? 2 : N >= 3 ? 1 : 0; // les tours sur lui-même pendant la montée
    let t0 = performance.now(), avant = t0, fini = false, choc = false, ouvert = false, decalage = 0;
    let tAnim = 0; // le temps des engrenages et cristaux : il s'accélère avec la tension
    const particules = [];
    const ondes = [];
    const gerbes = [];
    const jaillir = (n, force, x, y, o = {}) => {
      for (let i = 0; i < n; i++) {
        const a = (o.angle ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.ouverture ?? Math.PI * 1.3);
        const v = force * (0.4 + Math.random() * 0.8);
        particules.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1, duree: 0.9 + Math.random() * 1.4,
          t: (2 + Math.random() * 4) * dpr * (o.gros || 1), c: (o.couleurs || s.couleurs)[i % (o.couleurs || s.couleurs).length],
          forme: o.forme || (Math.random() < 0.6 ? "carre" : "rond"), gravite: o.gravite ?? 0.09, rot: Math.random() * 6,
        });
      }
    };
    function image(ms) {
      if (fini) return;
      taille();
      const dt = Math.min(0.05, (ms - avant) / 1000);
      avant = ms;
      let t = (ms - t0) / 1000 + decalage;
      const tr = ms / 1000; // le temps réel, pour les secousses (t s'arrête entre deux coups)
      if (coups && t >= POSE && !ouvert) {
        kc += (faits / coups - kc) * Math.min(1, dt * 6);
        if (faits >= coups && kc > 0.97) kc = 1;
        const te = kc >= 1 ? TREMBLE : POSE + kc * (TREMBLE - POSE - 0.001);
        decalage += te - t;
        t = te;
      }
      impulsion *= Math.exp(-dt * 7);
      const L = toile.width, H = toile.height;
      ctx.clearRect(0, 0, L, H);
      cfx.clearRect(0, 0, fx.width, fx.height);
      const cx = L / 2, cy = H * 0.5;

      // la chute, le rebond
      let dy = 0, ech = 1, dx = 0, rot = 0, lacet = 0.62 + Math.sin(tr * 0.6) * 0.08, tension = 0, vitAnim = 1;
      if (t < CHUTE) {
        const k = t / CHUTE;
        dy = -H * 0.7 * (1 - k * k);
      } else if (t < POSE) {
        const k = (t - CHUTE) / 0.35;
        ech = 1 - Math.sin(k * Math.PI) * 0.12; // il s'écrase un peu en touchant le sol
        dy = -Math.sin(k * Math.PI) * H * 0.04;
        if (!choc) {
          choc = true;
          auMoment("choc");
          jaillir(14 + N * 6, 3 * dpr, cx, H * 0.74, { couleurs: ["#cfd6e6", "#8d96aa", "#ffffff"], gravite: 0.12 });
          if (N >= 1) ondes.push({ t0: t, x: cx, y: H * 0.78, c: "#ffffff", ep: 2, vit: 1, plat: true });
        }
      }
      // la montée en tension : il tremble de plus en plus fort ; dès l'épique, il s'élève ; dès le
      // légendaire, il tourne sur lui-même ; la lueur grandit
      let lueur = 0;
      if (t >= POSE && t < TREMBLE) {
        const k = (t - POSE) / (TREMBLE - POSE);
        tension = k;
        const a = s.secousse * dpr * (0.3 + k * k * 1.4) + impulsion * 16 * dpr;
        dx = Math.sin(tr * 55) * a;
        rot = Math.sin(tr * 43) * (0.03 * (0.3 + k) + impulsion * 0.09);
        ech *= 1 + impulsion * 0.06;
        lueur = k;
        if (N >= 2) dy = -H * (0.04 + 0.03 * N) * lisse(k / 0.6) + Math.sin(tr * 3) * H * 0.008;
        if (TOURS) lacet += Math.PI * 2 * TOURS * lisse((k - 0.15) / 0.75);
        vitAnim = 1 + k * k * 14;
        if (Math.random() < 0.25 + k * 0.6) jaillir(1, (1.6 + N * 0.3) * dpr, cx + (Math.random() - 0.5) * L * 0.3, H * 0.52);
        // les étincelles aspirées vers le coffre, de plus en plus nombreuses
        if (N >= 2 && Math.random() < k * 0.8) {
          const a = Math.random() * Math.PI * 2, r = L * 0.45;
          particules.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.7, vx: -Math.cos(a) * r * 0.035, vy: -Math.sin(a) * r * 0.7 * 0.035, vie: 1, duree: 0.5, t: 2.5 * dpr, c: s.couleurs[(Math.random() * s.couleurs.length) | 0], forme: "rond", gravite: 0, rot: 0 });
        }
      }
      // l'ouverture : le couvercle saute (avec un ressort), la lumière jaillit
      let angle = 0;
      if (t >= TREMBLE) {
        const k = (t - TREMBLE) / 0.9;
        angle = 1.95 * ressort(k);
        lueur = 1;
        vitAnim = 3;
        if (N >= 2) dy = -H * (0.04 + 0.03 * N) * (1 - doux((t - TREMBLE) / 1.2)); // il se repose
        if (!ouvert) {
          ouvert = true;
          auMoment("ouvre");
          jaillir(60 + N * 30, (6 + N) * dpr, cx, H * 0.45);
          if (N >= 1) ondes.push({ t0: t, x: cx, y: cy, c: s.couleurs[1], ep: 3 + N, vit: 1 });
          if (N >= 3) { gerbes.push({ t0: t, flash: true }); auMoment("eclair"); }
          if (N >= 3) jaillir(40, 5 * dpr, cx, H * 0.42, { couleurs: [s.couleurs[0], s.couleurs[2] || s.couleurs[1], "#ffffff"], forme: "piece", gros: 1.6, gravite: 0.14 });
          if (N >= 4)
            for (const [d, c] of [[0.28, s.couleurs[2]], [0.56, s.couleurs[3]]]) {
              ondes.push({ t0: t + d, x: cx, y: cy, c, ep: 5, vit: 1.2 });
              gerbes.push({ t0: t + d, n: 50, c });
            }
        }
      }
      tAnim += dt * vitAnim;
      lid.tourne = ["x", 0, CHARNIERE, -angle];

      // les rayons qui tournent derrière le coffre (dès l'épique), pendant la tension puis ouvert
      const rayons = N >= 2 ? (t >= TREMBLE ? 1 : tension * 0.35) : 0;
      if (rayons > 0) {
        // ils s'éteignent avant le bord de la toile (sinon ses bords dessinaient un carré lumineux)
        const n = 10 + N * 2, R = Math.min(fx.width, fx.height) * 0.5;
        cfx.save();
        cfx.globalCompositeOperation = "lighter";
        cfx.translate(cx, cy + dy * 0.6);
        cfx.rotate(t * (0.25 + N * 0.08));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, w = 0.07 + 0.03 * Math.sin(t * 2 + i);
          const g = cfx.createLinearGradient(0, 0, Math.cos(a) * R, Math.sin(a) * R);
          g.addColorStop(0, s.couleurs[i % 2 ? 0 : 1] + "aa");
          g.addColorStop(1, s.couleurs[0] + "00");
          cfx.globalAlpha = rayons * 0.55;
          cfx.fillStyle = g;
          cfx.beginPath();
          cfx.moveTo(0, 0);
          cfx.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R);
          cfx.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R);
          cfx.closePath();
          cfx.fill();
        }
        cfx.restore();
        cfx.globalAlpha = 1;
      }
      // la lueur derrière et au-dessus du coffre, et la colonne de lumière qui monte de l'intérieur
      if (lueur > 0) {
        // le halo reste dans la toile : un rayon plus grand que la moitié de la toile serait coupé net
        // par ses bords (on voyait un carré pendant l'ouverture)
        const rayon = Math.min(Math.min(fx.width, fx.height) * 0.48, L * (0.15 + lueur * (0.35 + N * 0.04)));
        const g = cfx.createRadialGradient(cx, H * 0.48 + dy, 0, cx, H * 0.48 + dy, rayon);
        g.addColorStop(0, s.couleurs[1] + "cc");
        g.addColorStop(0.4, s.couleurs[0] + "55");
        g.addColorStop(1, s.couleurs[0] + "00");
        cfx.globalCompositeOperation = "lighter";
        cfx.fillStyle = g;
        cfx.fillRect(0, 0, fx.width, fx.height);
        if (t >= TREMBLE && N >= 1) {
          const k = doux((t - TREMBLE) / 0.6);
          // la colonne de lumière : un faisceau aux bords doux, plus large en haut, qui s'efface en
          // montant (des tranches, chacune fondue sur les côtés : pas de rectangle aux bords nets)
          const w0 = L * (0.12 + N * 0.025) * k * (1 + Math.sin(tr * 6) * 0.05);
          const bas = H * 0.5 + dy, haut = bas - H * 0.5 * k, tranches = 24;
          for (let i = 0; i < tranches; i++) {
            const y0 = bas - ((bas - haut) * i) / tranches, y1 = bas - ((bas - haut) * (i + 1)) / tranches;
            const f = i / tranches, w = w0 * (1 + f * 0.9);
            const g2 = cfx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
            g2.addColorStop(0, s.couleurs[0] + "00");
            g2.addColorStop(0.5, s.couleurs[1] + "ff");
            g2.addColorStop(1, s.couleurs[0] + "00");
            cfx.globalAlpha = 0.85 * (1 - f) * (1 - f);
            cfx.fillStyle = g2;
            cfx.fillRect(cx - w / 2, y1, w, y0 - y1 + 1);
          }
          cfx.globalAlpha = 1;
        }
        cfx.globalCompositeOperation = "source-over";
      }
      // les ondes de choc : un anneau qui s'élargit et s'efface
      for (let i = ondes.length - 1; i >= 0; i--) {
        const o = ondes[i];
        const k = ((o.reel ? tr : t) - o.t0) / (0.8 / o.vit);
        if (k < 0) continue;
        if (k > 1) { ondes.splice(i, 1); continue; }
        cfx.save();
        cfx.globalCompositeOperation = "lighter";
        cfx.globalAlpha = (1 - k) * 0.9;
        cfx.strokeStyle = o.c;
        cfx.lineWidth = o.ep * dpr * (1 - k * 0.6);
        cfx.beginPath();
        cfx.ellipse(o.x, o.y, L * 0.5 * doux(k), L * (o.plat ? 0.08 : 0.32) * doux(k), 0, 0, Math.PI * 2);
        cfx.stroke();
        cfx.restore();
      }
      // les gerbes en retard (mythique) et l'éclair blanc (légendaire, mythique)
      for (let i = gerbes.length - 1; i >= 0; i--) {
        const g = gerbes[i];
        if (t < g.t0) continue;
        if (g.flash) {
          const k = (t - g.t0) / 0.35;
          if (k > 1) { gerbes.splice(i, 1); continue; }
          // l'éclair : une boule de lumière blanche qui s'efface (l'écran entier s'illumine en CSS, voir
          // .ouverture3d.eclair) ; un rectangle plein dessinait le cadre de la toile
          const r = Math.min(fx.width, fx.height) * 0.5;
          const e = cfx.createRadialGradient(cx, cy, 0, cx, cy, r);
          e.addColorStop(0, `rgba(255,255,255,${(1 - k) * 0.95})`);
          e.addColorStop(0.5, `rgba(255,255,255,${(1 - k) * 0.35})`);
          e.addColorStop(1, "rgba(255,255,255,0)");
          cfx.fillStyle = e;
          cfx.fillRect(0, 0, fx.width, fx.height);
          continue;
        }
        jaillir(g.n, 7 * dpr, cx, cy, { couleurs: [g.c, "#ffffff"], ouverture: Math.PI * 2, gravite: 0.05 });
        gerbes.splice(i, 1);
      }
      // l'ombre au sol (plus petite quand il s'élève)
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, .35)";
      const haut = Math.min(1, Math.max(0, -dy / (H * 0.2)));
      const ombre = (t < CHUTE ? 0.3 + 0.7 * (t / CHUTE) : 1) * (1 - haut * 0.45);
      ctx.beginPath();
      ctx.ellipse(cx, H * 0.8, L * 0.28 * ombre, H * 0.05 * ombre, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // le coffre
      ctx.save();
      ctx.translate(cx + dx, H * 0.55 + dy);
      ctx.rotate(rot);
      ctx.scale(1 / ech > 1 ? 1 + (1 - ech) : 1, ech);
      ctx.translate(-cx, -H * 0.55);
      WIKI3D.dessiner(ctx, m, L, H, lacet, 0.42, tAnim, 0.8);
      ctx.restore();
      // les particules : carrés, ronds, et pièces qui tournent (légendaire, mythique)
      for (let i = particules.length - 1; i >= 0; i--) {
        const p = particules[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravite * dpr;
        p.vx *= 0.985;
        p.rot += 0.2;
        p.vie -= dt / p.duree;
        if (p.vie <= 0) { particules.splice(i, 1); continue; }
        cfx.globalAlpha = Math.min(1, p.vie * 1.5);
        cfx.fillStyle = p.c;
        if (p.forme === "carre") cfx.fillRect(p.x - p.t / 2, p.y - p.t / 2, p.t, p.t);
        else if (p.forme === "piece") {
          const w = Math.abs(Math.cos(p.rot)) * p.t;
          cfx.fillRect(p.x - w / 2, p.y - p.t / 2, Math.max(1, w), p.t);
        } else { cfx.beginPath(); cfx.arc(p.x, p.y, p.t / 2, 0, Math.PI * 2); cfx.fill(); }
      }
      cfx.globalAlpha = 1;
      // après l'ouverture, des étincelles qui montent encore, plus nombreuses pour les rares
      if (t > OUVRE && Math.random() < 0.25 + N * 0.12) jaillir(1, 2.2 * dpr, cx + (Math.random() - 0.5) * L * 0.2, H * 0.45);
      if (t > OUVRE && !image.signale) { image.signale = true; auMoment("fin"); }
      if (!toile.isConnected) { fini = true; return; }
      requestAnimationFrame(image);
    }
    if (calmeOk()) decalage = OUVRE; // pas d'animation : directement ouvert
    requestAnimationFrame(image);
    return {
      /** Saute l'attente : le couvercle s'ouvre tout de suite. */
      passer: () => { if (coups) return; const t = (performance.now() - t0) / 1000 + decalage; if (t < TREMBLE) decalage += TREMBLE - t; },
      /** Un coup sur la serrure : le coffre sursaute, des étincelles jaillissent. Renvoie les coups restants. */
      coup: () => {
        if (ouvert || faits >= coups) return 0;
        faits++;
        impulsion = 1;
        const L = toile.width, H = toile.height;
        jaillir(10 + faits * 4 + N * 4, (3 + faits * 0.6 + N * 0.5) * dpr, L / 2, H * 0.55, { couleurs: faits === coups ? [s.couleurs[0], "#ffffff"] : ["#ffffff", s.couleurs[1], "#ffe9a8"] });
        if (faits >= 2) ondes.push({ reel: true, t0: performance.now() / 1000, x: L / 2, y: H * 0.5, c: s.couleurs[1], ep: 1 + faits, vit: 0.8 });
        return coups - faits;
      },
      arreter: () => { fini = true; },
    };
  }

  // ───── les sons de l'ouverture, synthétisés (Web Audio, aucun fichier) ─────
  // choc : le coffre touche le sol ; ouvre : le bois grince, le loquet saute, puis un accord qui
  // s'enrichit avec la rareté (une note de plus par rareté), des pièces dès le légendaire, et pour le
  // mythique un souffle et une cloche. Coupé si le joueur a éteint le son (localStorage « sc-son »).
  let audio = null;
  const sonActif = () => localStorage.getItem("sc-son") !== "0";
  function contexte() {
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }
  /** Un bruit blanc de d secondes (pour les chocs, le loquet, le souffle). */
  function bruit(a, d) {
    const b = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate);
    const x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource();
    s.buffer = b;
    return s;
  }
  /** Une note : fréquence, début, durée, forme, volume, glissé vers une autre fréquence. */
  function note(a, sortie, f, t0, d, forme = "sine", vol = 0.2, vers = null) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = forme;
    o.frequency.setValueAtTime(f, t0);
    if (vers) o.frequency.exponentialRampToValueAtTime(vers, t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(sortie);
    o.start(t0);
    o.stop(t0 + d + 0.05);
  }
  function filtre(a, type, f, q = 1) { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }
  const ACCORDS = { commun: [523], rare: [523, 659], epique: [523, 659, 784], legendaire: [523, 659, 784, 1047], mythique: [523, 659, 784, 988, 1175] };
  function son(rarete, moment) {
    if (!sonActif()) return;
    const a = contexte();
    if (!a) return;
    const N = (STYLES[rarete] || STYLES.commun).niveau;
    const t = a.currentTime + 0.01;
    const sortie = a.createGain();
    sortie.gain.value = 0.55;
    sortie.connect(a.destination);
    if (moment === "choc") {
      // le coffre touche le sol : un coup sourd, et la poussière
      note(a, sortie, 110 + N * 6, t, 0.28, "sine", 0.55, 42);
      const b = bruit(a, 0.18), g = a.createGain();
      g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      b.connect(filtre(a, "lowpass", 900)).connect(g).connect(sortie);
      b.start(t);
    } else if (moment === "ouvre") {
      // le bois qui grince, puis le loquet
      note(a, sortie, 190, t, 0.22, "sawtooth", 0.05, 120);
      const k = bruit(a, 0.05), gk = a.createGain();
      gk.gain.setValueAtTime(0.4, t + 0.05); gk.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      k.connect(filtre(a, "highpass", 2500)).connect(gk).connect(sortie);
      k.start(t + 0.05);
      // l'accord, en arpège, plus riche avec la rareté
      const acc = ACCORDS[rarete] || ACCORDS.commun;
      acc.forEach((f, i) => {
        note(a, sortie, f, t + 0.12 + i * 0.07, 1.1 + N * 0.25, "triangle", 0.13);
        note(a, sortie, f * 2, t + 0.12 + i * 0.07, 0.6 + N * 0.15, "sine", 0.04);
      });
      // la pluie de pièces (légendaire, mythique)
      if (N >= 3) for (let i = 0; i < 14 + (N - 3) * 10; i++) note(a, sortie, 2200 + Math.random() * 1800, t + 0.3 + Math.random() * 1.1, 0.09, "square", 0.025);
      // le mythique : un grand souffle qui monte, et une cloche
      if (N >= 4) {
        const s = bruit(a, 1.6), gs = a.createGain(), bp = filtre(a, "bandpass", 400, 0.8);
        bp.frequency.setValueAtTime(300, t);
        bp.frequency.exponentialRampToValueAtTime(3500, t + 1.4);
        gs.gain.setValueAtTime(0.0001, t); gs.gain.exponentialRampToValueAtTime(0.3, t + 0.5); gs.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        s.connect(bp).connect(gs).connect(sortie);
        s.start(t);
        note(a, sortie, 1568, t + 0.35, 2.6, "sine", 0.12);
        note(a, sortie, 1568 * 2.76, t + 0.35, 1.4, "sine", 0.03);
      }
    } else if (moment === "eclair") {
      // l'éclair : un scintillement aigu
      for (let i = 0; i < 6; i++) note(a, sortie, 3000 + i * 400, t + i * 0.03, 0.25, "sine", 0.03);
    }
  }

  window.COFFRES3D = { icone, vue, ouverture, modele, STYLES, RARETES, son, sonActif };
})();
