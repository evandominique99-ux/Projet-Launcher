/* Les secrets du site (easter eggs). Chacun se valide une fois par compte auprès du serveur
   (POST /api/secrets, voir SECRETS dans progression.js), qui donne la récompense. Sans compte, le
   secret est gardé de côté et réclamé à la prochaine connexion. Les indices sont dans Succès.
     konami  ↑ ↑ ↓ ↓ ← → ← → B A, n'importe où
     lune    cliquer 7 fois sur la lune en moins de 6 secondes
     etoile  attraper l'étoile filante qui traverse le ciel de temps en temps
     logo    cliquer 10 fois sur un logo en moins de 5 secondes
     brume   taper « brume » au clavier (hors d'un champ de texte)
     perdu   ouvrir une adresse qui n'existe pas (app.js)
     oeuf    chercher « œuf » ou « Pâques » dans le wiki Create (wiki-encyclo.js) */
(function () {
  "use strict";
  const CLE_ATTENTE = "sparnacraft.secrets-en-attente";
  const dejaVus = new Set(); // ce qu'on a déjà fêté dans cette page (pas deux fois l'animation)

  const enAttente = () => { try { return JSON.parse(localStorage.getItem(CLE_ATTENTE) || "[]"); } catch { return []; } };
  const garder = (l) => localStorage.setItem(CLE_ATTENTE, JSON.stringify([...new Set(l)]));
  const tranquille = () => (typeof calme === "function" ? calme() : false);
  const dansUnChamp = () => /input|textarea|select/i.test((document.activeElement || {}).tagName || "") || (document.activeElement && document.activeElement.isContentEditable);

  // ───────────── la révélation ─────────────
  /** Le grand panneau « Secret trouvé ! », avec la récompense, puis il s'efface tout seul. */
  function reveler(titre, texte, details) {
    document.querySelector(".secret-revele")?.remove();
    const b = el("div", "secret-revele");
    b.setAttribute("role", "status");
    const oeuf = el("div", "secret-oeuf");
    oeuf.append(el("span", "secret-coquille haut"), el("span", "secret-coquille bas"), el("span", "secret-eclat"));
    const t = el("div", "secret-texte");
    t.append(el("p", "secret-sur", "SECRET TROUVÉ"), el("h3", null, titre), el("p", null, texte));
    if (details) t.append(details);
    const fermer = el("button", "secret-fermer", "✕");
    fermer.type = "button";
    fermer.setAttribute("aria-label", "Fermer");
    fermer.addEventListener("click", () => b.remove());
    b.append(oeuf, t, fermer);
    // des confettis en pixels, aux couleurs du site
    if (!tranquille())
      for (let i = 0; i < 26; i++) {
        const c = el("i", "secret-confetti");
        c.style.setProperty("--x", `${Math.random() * 360 - 180}px`);
        c.style.setProperty("--y", `${-80 - Math.random() * 160}px`);
        c.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
        c.style.setProperty("--c", ["#7fa6ff", "#bcd0ff", "#ffffff", "#9ef0ff", "#c9a7ff"][i % 5]);
        c.style.animationDelay = `${0.35 + Math.random() * 0.2}s`;
        b.append(c);
      }
    document.body.append(b);
    clearTimeout(reveler.minuterie);
    reveler.minuterie = setTimeout(() => { b.classList.add("part"); setTimeout(() => b.remove(), 600); }, 9000);
  }

  /** Un secret est trouvé : on le valide auprès du serveur (ou on le garde pour plus tard). */
  async function trouver(id) {
    if (dejaVus.has(id)) return;
    dejaVus.add(id);
    if (!moi) {
      garder([...enAttente(), id]);
      const l = el("a", "bouton petit", "Se connecter pour la récupérer");
      l.href = "#connexion";
      reveler("Tu as trouvé quelque chose…", "Une récompense t'attend : connecte-toi (ou crée ton compte), elle sera ajoutée tout de suite.", l);
      return;
    }
    try {
      const r = await api("POST", "/api/secrets", { id });
      if (r.deja) return; // déjà trouvé : l'animation suffit
      const d = el("div", "secret-details");
      d.append(el("p", "secret-gain", "🎁 " + r.gain));
      if (r.tous) d.append(el("p", "secret-gain tous", "🥚 Tous les secrets trouvés ! En plus : " + r.tous));
      if (r.succesNoms && r.succesNoms.length) d.append(el("p", "secret-gain succes", (r.succesNoms.length > 1 ? "Succès débloqués : " : "Succès débloqué : ") + r.succesNoms.join(", ")));
      d.append(el("p", "secret-compte", `${r.trouves} / ${r.total} secrets trouvés`));
      const liens = el("div", "secret-liens");
      if (r.coffre) { const a = el("a", "bouton petit", "Voir mon coffre"); a.href = "#boutique"; liens.append(a); }
      const s = el("a", "bouton petit secondaire", "Voir la chasse aux secrets"); s.href = "#succes?onglet=secrets"; liens.append(s);
      d.append(liens);
      reveler(r.nom, "Bien joué ! Ce secret est à toi pour toujours.", d);
      await chargerMoi();
      if (typeof afficherMenuCompte === "function") afficherMenuCompte();
      if (typeof window.afficherCoffres === "function" && location.hash.startsWith("#boutique")) window.afficherCoffres();
      // la page Succès ouverte se met à jour tout de suite (sans rafraîchir)
      if (location.hash.startsWith("#succes") && typeof RENDUS !== "undefined" && RENDUS.succes) RENDUS.succes(new URLSearchParams(location.hash.split("?")[1] || ""));
    } catch (e) {
      dejaVus.delete(id);
      console.warn("secret", e);
    }
  }
  window.addEventListener("secret-trouve", (e) => trouver(e.detail));

  /** Après une connexion : les secrets trouvés sans compte sont réclamés. */
  async function reclamer() {
    const l = enAttente();
    if (!moi || !l.length) return;
    garder([]);
    for (const id of l) { dejaVus.delete(id); await trouver(id); }
  }
  window.addEventListener("hashchange", () => setTimeout(reclamer, 800));
  setTimeout(reclamer, 1500);

  // ───────────── konami et brume : au clavier ─────────────
  const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let suite = [], tape = "";
  document.addEventListener("keydown", (e) => {
    if (dansUnChamp() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    suite = [...suite, k].slice(-KONAMI.length);
    if (suite.join() === KONAMI.join()) { suite = []; modeRetro(); trouver("konami"); }
    if (k.length === 1) {
      tape = (tape + k).slice(-10);
      if (tape.endsWith("brume")) { tape = ""; vagueDeBrume(); trouver("brume"); }
    }
  });

  /** Le code de triche : le site passe en « 8 bits » quelques secondes. */
  function modeRetro() {
    if (tranquille()) return;
    document.documentElement.classList.add("retro-8bit");
    const t = el("div", "retro-bandeau");
    t.append(el("b", null, "CODE ACCEPTÉ"), el("span", null, "+30 VIES · MODE 8 BITS"));
    document.body.append(t);
    setTimeout(() => { document.documentElement.classList.remove("retro-8bit"); t.remove(); }, 4200);
  }
  /** « brume » : une grande vague de brume traverse l'écran. */
  function vagueDeBrume() {
    if (tranquille()) return;
    const v = el("div", "vague-brume");
    for (let i = 0; i < 3; i++) v.append(el("span"));
    document.body.append(v);
    setTimeout(() => v.remove(), 4600);
  }

  // ───────────── la lune et le logo : au clic ─────────────
  let clicsLune = [], clicsLogo = [];
  document.addEventListener("click", (e) => {
    // la lune est derrière le contenu : on regarde si le clic tombe sur elle (hors liens et boutons)
    const lune = document.querySelector(".scene .lune");
    if (lune && !e.target.closest("a, button, input, textarea, select, label, canvas, dialog, .carte, .bloc, .encyclo")) {
      const r = lune.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < r.width / 2 + 6) {
        const t = Date.now();
        clicsLune = [...clicsLune.filter((x) => t - x < 6000), t];
        lune.classList.remove("touchee");
        void lune.offsetWidth;
        lune.classList.add("touchee");
        if (clicsLune.length >= 7) {
          clicsLune = [];
          lune.classList.add("decrochee");
          setTimeout(() => lune.classList.remove("decrochee"), 3800);
          trouver("lune");
        }
      }
    }
    const logo = e.target.closest(".marque-logo, .heros-logo, .logo-tourne");
    if (logo) {
      const t = Date.now();
      clicsLogo = [...clicsLogo.filter((x) => t - x < 5000), t];
      const img = logo.matches("img") ? logo : logo.querySelector("img");
      if (img) {
        img.style.setProperty("--vitesse", `${Math.max(0.15, 1.2 - clicsLogo.length * 0.11)}s`);
        img.classList.add("emballe");
        // il se calme tout seul si on arrête de cliquer (avant, il tournait sans fin et faisait ramer la page)
        clearTimeout(img._calmer);
        img._calmer = setTimeout(() => img.classList.remove("emballe"), 1600);
      }
      if (clicsLogo.length >= 10) {
        clicsLogo = [];
        if (img && !tranquille()) {
          img.classList.add("envol");
          setTimeout(() => img.classList.remove("envol", "emballe"), 2400);
        }
        trouver("logo");
      }
    }
  });
  // le curseur change sur la lune, pour qu'on ait envie d'essayer
  document.addEventListener("pointermove", (e) => {
    const lune = document.querySelector(".scene .lune");
    if (!lune) return;
    const r = lune.getBoundingClientRect();
    const sur = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width / 2 && !e.target.closest("a, button, input, .carte, .bloc");
    document.documentElement.classList.toggle("sur-lune", sur);
  }, { passive: true });

  // ───────────── l'étoile filante ─────────────
  /** Une étoile filante traverse le ciel (toutes les 40 à 90 s) ; on a un peu moins de 3 s pour la cliquer. */
  function lancerEtoile() {
    document.querySelector(".etoile-filante")?.remove();
    const b = el("button", "etoile-filante");
    b.type = "button";
    b.setAttribute("aria-label", "Une étoile filante ! Fais un vœu");
    b.style.setProperty("--depart", `${25 + Math.random() * 55}vw`);
    b.style.setProperty("--haut", `${8 + Math.random() * 20}vh`);
    b.addEventListener("click", () => {
      b.classList.add("attrapee");
      setTimeout(() => b.remove(), 700);
      trouver("etoile");
    });
    b.addEventListener("animationend", (e) => { if (e.animationName === "etoile-file") b.remove(); });
    document.body.append(b);
  }
  function etoileFilante() {
    if (!tranquille() && document.visibilityState === "visible" && !document.querySelector("dialog[open], .ouverture3d, .ouverture-coffre")) lancerEtoile();
    setTimeout(etoileFilante, 40000 + Math.random() * 50000);
  }
  setTimeout(etoileFilante, 12000 + Math.random() * 14000);
  // pour l'équipe (et les curieux de la console) : en faire passer une tout de suite
  window.etoileFilante = lancerEtoile;
})();
