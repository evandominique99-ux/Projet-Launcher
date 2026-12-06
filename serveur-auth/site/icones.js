/* Site SparnaCraft : les icônes du site, au trait, dans le style de celles du menu (24 × 24,
   trait de 1,7, dégradé « brume » #g-brume défini dans index.html).
   Plus aucun émoji sur le site : tout émoji connu, où qu'il soit (pages, articles venus du serveur,
   listes construites en JavaScript), est remplacé à l'affichage par son icône. Un émoji inconnu
   reste tel quel. Les champs de saisie ne sont jamais touchés.
   window.icone(nom, classe) → un <svg> ; window.ICONES : les noms disponibles. */
"use strict";
(() => {
  const P = {
    cadeau: '<rect x="3.5" y="9" width="17" height="11.5" rx="2"/><path d="M12 9v11.5M3.5 13.5h17M12 9c-1.7-3.4-5.6-4.3-6.1-1.6S10 9 12 9zm0 0c1.7-3.4 5.6-4.3 6.1-1.6S14 9 12 9z"/>',
    eclair: '<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/>',
    boucle: '<path d="M4 9.5a7.5 7.5 0 0 1 13.2-3.8L19.5 8M19.5 3.5V8H15"/><path d="M20 14.5a7.5 7.5 0 0 1-13.2 3.8L4.5 16M4.5 20.5V16H9"/>',
    etincelle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5v4M17 17.5h4M5 3.5v3M3.5 5h3"/>',
    roue: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5"/><circle cx="12" cy="12" r="6.4"/>',
    epingle: '<path d="M9 3.5h6l-1 5.5 3.5 3.5h-11L10 9z"/><path d="M12 12.5v8"/>',
    cle: '<circle cx="8" cy="12" r="4"/><path d="M12 12h8.5M17.5 12v3M20.5 12v2.5"/>',
    argent: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
    salut: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 6.5-6 6.5-2.6 0-4.3-1.3-5.6-3.6L3.6 13.5a1.4 1.4 0 0 1 2.3-1.6L8 14.5"/>',
    or: '<circle cx="12" cy="14" r="5.5"/><path d="M8.5 3.5L12 8.5l3.5-5M12 11.5v5M10.5 12.5L12 11.5"/>',
    argentM: '<circle cx="12" cy="14" r="5.5"/><path d="M8.5 3.5L12 8.5l3.5-5M10 12.2a2 2 0 0 1 3.6 1c0 1.6-3.6 3.3-3.6 3.3h4"/>',
    bronze: '<circle cx="12" cy="14" r="5.5"/><path d="M8.5 3.5L12 8.5l3.5-5M10.2 12a2 2 0 1 1 1.8 2.2 2 2 0 1 1-1.8 2.3"/>',
    coupe: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5v3.5M8.5 20h7"/>',
    accord: '<path d="M2.5 11l4-4 3 1.5 3-2 4 2 5 3.5"/><path d="M2.5 11l6 6.5c.8.8 2 .8 2.7 0l.3-.3M21.5 11l-5 5.5M11.5 17.2l1.3 1.3c.8.8 2 .8 2.7 0l1-1M9 15l2.2 2.2M6.5 7l3.5 4c.9 1 2.4.9 3.2-.2l1.3-1.8"/>',
    machine: '<rect x="4" y="5" width="13" height="15" rx="2.5"/><path d="M7 9h7v5H7zM9.5 9v5M17 9h2.5v3"/><circle cx="19.5" cy="7.5" r="1.3"/><path d="M8 17.5h5"/>',
    oeuf: '<path d="M12 3c3.8 0 6.5 6 6.5 10.2A6.5 6.5 0 0 1 12 20.5a6.5 6.5 0 0 1-6.5-7.3C5.5 9 8.2 3 12 3z"/><path d="M6 12.5l2.5-1.5 2 1.5 2-1.5 2 1.5 2.5-1.5"/>',
    jouer: '<path d="M8 5.5v13l10.5-6.5z"/>',
    puzzle: '<path d="M5 8.5h3.5a2 2 0 1 1 4 0H16v3.5a2 2 0 1 1 0 4V19.5H5v-3.5a2 2 0 1 0 0-4z"/>',
    personnage: '<rect x="8.5" y="2.5" width="7" height="6" rx="1"/><path d="M8 9.5h8v6H8zM8 15.5v6M16 15.5v6M12 15.5v6M5.5 9.5v5.5M18.5 9.5v5.5"/>',
    point: '<circle cx="12" cy="12" r="4.5"/>',
    ecran: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>',
    ampoule: '<path d="M9 17.5h6M10 20.5h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v1.6h5V16c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
    palette: '<path d="M12 3a9 9 0 0 0 0 18c1.3 0 1.8-.9 1.4-1.9-.5-1.1.2-2.1 1.3-2.1H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10.5" cy="7" r="1.1"/><circle cx="15" cy="7.5" r="1.1"/>',
    groupe: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.8-3.4 3.2-5 6-5s5.2 1.6 6 5"/><circle cx="16.5" cy="7.5" r="2.6"/><path d="M16.5 13c2.4 0 4.1 1.3 4.7 4"/>',
    boite: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
    cadenas: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5"/>',
    medaille: '<path d="M8 3h8l-2 6h-4z"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
    retour: '<path d="M9 5.5L4.5 10 9 14.5"/><path d="M4.5 10H15a5 5 0 0 1 0 10h-3"/>',
    aile: '<path d="M21 4.5c-6 0-12.5 2.5-16 9l1.8 1.2C9 11.5 12 10 15 9.5c-2.5 1.5-5 3.6-6.5 6.5l1.8 1c2-3 5.2-5 8.2-5.8-1.5 1.4-2.6 3.3-3.2 5.3l1.9.6C18.5 12 21 7.5 21 4.5z"/>',
    couronne: '<path d="M3.5 8l4 3.5L12 5l4.5 6.5 4-3.5-1.5 10h-14z"/><path d="M5 20.5h14"/>',
    flamme: '<path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4.5-4-6.5-4.5-11-2.5 2-3.5 4.5-3.5 6.5-1-1-1.5-2.3-1.5-3.5C6.5 8.5 5.5 11.5 5.5 14.5A6.5 6.5 0 0 0 12 21z"/><path d="M12 21a2.8 2.8 0 0 1-2.8-2.8c0-2 1.6-2.7 2.8-4.7 1.2 2 2.8 2.7 2.8 4.7A2.8 2.8 0 0 1 12 21z"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.5 3.8 5.3 3.8 8.5s-1.2 6-3.8 8.5c-2.6-2.5-3.8-5.3-3.8-8.5s1.2-6 3.8-8.5z"/>',
    manette: '<path d="M7 8h10a4 4 0 0 1 4 4.5l-.6 3.4a2.5 2.5 0 0 1-4.3 1.3L14.5 15h-5l-1.6 2.2a2.5 2.5 0 0 1-4.3-1.3L3 12.5A4 4 0 0 1 7 8z"/><path d="M7.5 11v3M6 12.5h3M16 11.5v.01M17.5 13.5v.01"/>',
    profil: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20.2c1.1-3.9 3.9-5.9 7.2-5.9s6.1 2 7.2 5.9"/>',
    lien: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    parchemin: '<path d="M7 4h11a2 2 0 0 1 2 2v1.5h-4M7 4a2 2 0 0 0-2 2v12a2.5 2.5 0 0 0 2.5 2.5H16a2 2 0 0 0 2-2V7.5"/><path d="M8.5 9h6M8.5 12.5h6M8.5 16h4"/>',
    chapeau: '<path d="M3 17.5h18M6 17.5c.5-1 1-1.6 2-2V6.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v9c1 .4 1.5 1 2 2"/><path d="M8 12.5h8"/>',
    course: '<circle cx="14.5" cy="4.5" r="2"/><path d="M6 11l3-3.5 4.5 1 2.5 3.5 3 1M10.5 8.5L9 14l3.5 2.5-1 4.5M9 14l-4.5 4"/>',
    souris: '<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><path d="M12 3v6M6.5 9h11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    cloche: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    balai: '<path d="M15.5 3.5L11 9.5"/><path d="M11 9.5l-5.5 3 6 6 3-5.5z"/><path d="M7.5 15l-3 4M10 17.5l-2.5 3"/>',
    graphe: '<path d="M4 4v16h16"/><path d="M7.5 9l3.5 3.5 3-3 4.5 6"/><path d="M18.5 12v3.5H15"/>',
    fusee: '<path d="M14 4.5c3-1.2 5.5-1 5.5-1s.2 2.5-1 5.5L13 14.5 9.5 11z"/><path d="M9.5 11l-4 .5L3.5 14l4 .5M13 14.5l-.5 4L10 20.5l-.5-4"/><circle cx="15.5" cy="8.5" r="1.4"/><path d="M6 18c-1 1-1.5 2.5-1.5 2.5S6 20 7 19"/>',
    cerveau: '<path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.3A3 3 0 0 0 7 17.5a2.7 2.7 0 0 0 5 1V6.3A2.5 2.5 0 0 0 9 4.5z"/><path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.3 3 3 0 0 1-2.5 4.7 2.7 2.7 0 0 1-5 1"/>',
    pinceau: '<path d="M18.5 3.5L10 12l2 2 8.5-8.5a1.4 1.4 0 0 0-2-2z"/><path d="M10 12c-2 0-3.5 1.5-3.5 3.5 0 1.5-1 2.5-3 3 2 1.5 6 1.5 7.5 0 1.5-1.5 1.5-3.5 1-4.5"/>',
    dossier: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    telecharger: '<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4.5 19.5h15"/>',
    outils: '<rect x="3.5" y="8.5" width="17" height="11" rx="2"/><path d="M9 8.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2.5M3.5 13h17M10.5 13v2h3v-2"/>',
    pioche: '<path d="M4 9c4.5-4 11.5-4 16 0"/><path d="M12 6.5L5 20.5"/>',
    recu: '<path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>',
    sablier: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    jeton: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><path d="M12 9.5v5"/>',
    porte: '<path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21M3.5 21h17"/><path d="M14.5 12.5v.01"/>',
    journal: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M7 8.5h10M7 12h4M7 15.5h4M13.5 12h3.5v3.5h-3.5z"/>',
    question: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.9c0 1.6-2.4 2.1-2.4 3.6M12 17v.01"/>',
    fleche: '<path d="M7 17L17 7M9 7h8v8"/>',
    largeur: '<path d="M3.5 12h17M7 8.5L3.5 12 7 15.5M17 8.5l3.5 3.5-3.5 3.5"/>',
    bouclier: '<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z"/>',
    etoile: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    tv: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M8 21h8M9 2.5l3 3.5 3-3.5"/>',
    film: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 9l2.6-5 15 2.4L18 9M8.5 4.5L7 8.6M13.5 5.3L12 9"/>',
    cristal: '<path d="M12 2.5l4.5 6-4.5 13-4.5-13z"/><path d="M7.5 8.5h9"/>',
    feuille: '<path d="M5 19c0-8 5-13.5 14-14-.5 9-6 14-14 14z"/><path d="M5 19l8-8"/>',
    casquette: '<path d="M4 15c0-5 3.6-9 8-9s8 4 8 9"/><path d="M2.5 15h19M12 6V4"/>',
    diamant: '<path d="M6 4h12l3.5 5L12 20.5 2.5 9z"/><path d="M2.5 9h19M9 4l3 16.5L15 4"/>',
    shuriken: '<path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z"/><circle cx="12" cy="11" r="1.6"/>',
    loupe: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
    lune: '<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z"/>',
    coeur: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    vote: '<path d="M4 13.5l4.5 4.5L20 6.5"/>',
    renard: '<path d="M4 4l4 5h8l4-5-1 9-7 7-7-7z"/><path d="M9.5 13v.01M14.5 13v.01M11 16h2"/>',
    epee: '<path d="M18.5 3.5h2v2L9 17l-2-2z"/><path d="M5 13l6 6M6.5 17.5l-3 3"/>',
  };
  window.ICONES = Object.keys(P);

  // chaque émoji du site → son icône
  const EMOJIS = {
    "🎁": "cadeau", "⚡": "eclair", "🔁": "boucle", "✨": "etincelle", "⚙": "roue", "📌": "epingle", "🗝": "cle", "🔑": "cle", "💸": "argent", "💰": "argent",
    "👋": "salut", "🥇": "or", "🥈": "argentM", "🥉": "bronze", "🏆": "coupe", "🤝": "accord", "🎰": "machine", "🥚": "oeuf", "▶": "jouer", "🧩": "puzzle",
    "🧍": "personnage", "🟢": "point", "🖥": "ecran", "💡": "ampoule", "🎨": "palette", "👥": "groupe", "📦": "boite", "🔐": "cadenas", "🔒": "cadenas", "🎖": "medaille",
    "↩": "retour", "🪽": "aile", "👑": "couronne", "🔥": "flamme", "🌐": "globe", "🌍": "globe", "🎮": "manette", "👤": "profil", "🔗": "lien", "📜": "parchemin",
    "🎩": "chapeau", "🏃": "course", "🖱": "souris", "➕": "plus", "🔔": "cloche", "🧹": "balai", "📉": "graphe", "📈": "graphe", "🚀": "fusee", "🧠": "cerveau",
    "🖌": "pinceau", "🗂": "dossier", "⬇": "telecharger", "🧰": "outils", "⛏": "pioche", "🧾": "recu", "⏳": "sablier", "🪙": "jeton", "🚪": "porte", "📰": "journal",
    "❓": "question", "↗": "fleche", "↔": "largeur", "🛡": "bouclier", "⭐": "etoile", "🌟": "etoile", "📺": "tv", "🎬": "film", "🦸": "bouclier", "🔮": "cristal",
    "🌿": "feuille", "🎉": "cadeau", "🧢": "casquette", "💎": "diamant", "🍥": "shuriken", "🔎": "loupe", "🔍": "loupe", "📸": "camera", "🌙": "lune", "❤": "coeur",
    "🗳": "vote", "✅": "vote", "🦊": "renard", "🗡": "epee", "⚔": "epee", "💇": "personnage", "🛠": "outils", "🎭": "masque", "🧥": "personnage", "🛒": "cadeau",
    "📝": "parchemin", "🔄": "boucle", "🎯": "etoile", "🧱": "boite", "🏠": "porte", "📣": "cloche", "🗺": "globe", "🙌": "salut", "😊": "etincelle", "🎄": "etincelle",
  };
  P.masque = '<path d="M3.5 7.5c3-1.2 5.8-1.5 8.5-1.5s5.5.3 8.5 1.5c0 6.5-3.5 10-8.5 10S3.5 14 3.5 7.5z"/><path d="M7 10.5c1-.8 2.3-.8 3.2 0M13.8 10.5c1-.8 2.3-.8 3.2 0M9.5 14c1.5 1 3.5 1 5 0"/>';

  /** Une icône du site, au trait (classe facultative). */
  window.icone = (nom, classe) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("class", "ico-site" + (classe ? " " + classe : ""));
    s.innerHTML = `<g fill="none" stroke="url(#g-brume)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${P[nom] || P.etincelle}</g>`; // tracés écrits ici même
    return s;
  };

  // ── le remplacement des émojis ──
  const RE = /\p{Extended_Pictographic}[️⃣]?/gu;
  const IGNORER = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "CODE", "PRE", "svg", "SVG", "CANVAS", "TITLE"]);
  const nomDe = (e) => EMOJIS[e.replace(/[️⃣]/g, "")];
  function remplacerTexte(n) {
    const t = n.nodeValue;
    if (!t || !RE.test(t)) return;
    RE.lastIndex = 0;
    const p = n.parentNode;
    if (!p || IGNORER.has(p.nodeName) || p.closest?.("[contenteditable], .sans-icones")) return;
    const frag = document.createDocumentFragment();
    let dernier = 0;
    let change = false;
    for (const m of t.matchAll(RE)) {
      const nom = nomDe(m[0]);
      if (!nom) continue;
      if (m.index > dernier) frag.append(t.slice(dernier, m.index));
      frag.append(window.icone(nom, "ico-emoji"));
      dernier = m.index + m[0].length;
      change = true;
    }
    if (!change) return;
    // une espace collée juste après l'icône est inutile : l'icône a sa marge
    frag.append(t.slice(dernier).replace(/^ /, ""));
    p.replaceChild(frag, n);
  }
  function parcourir(racine) {
    if (racine.nodeType === 3) return remplacerTexte(racine);
    if (racine.nodeType !== 1 || IGNORER.has(racine.nodeName)) return;
    // les attributs title et aria-label : l'émoji est simplement retiré
    for (const a of ["title", "aria-label", "placeholder"]) {
      const v = racine.getAttribute && racine.getAttribute(a);
      if (v && RE.test(v)) racine.setAttribute(a, v.replace(RE, (e) => (nomDe(e) ? "" : e)).trim());
      RE.lastIndex = 0;
    }
    const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
    const textes = [];
    while (w.nextNode()) textes.push(w.currentNode);
    textes.forEach(remplacerTexte);
  }
  const observateur = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") remplacerTexte(m.target);
      else m.addedNodes.forEach(parcourir);
    }
  });
  const demarrer = () => {
    parcourir(document.body);
    observateur.observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) demarrer();
  else document.addEventListener("DOMContentLoaded", demarrer);
})();
