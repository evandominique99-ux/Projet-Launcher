/* Site SparnaCraft : les blocs en 3D des articles. Un bloc est une ligne seule entre crochets, dans le
   texte de l'article (la syntaxe est décrite en tête de ARTICLES_DEPART, communaute.js) :
     [3d: modele | légende]   [3d-rangee: a, b | légende]   [coffres]   [medailles]
     [cosmetiques: id, id | légende]   [recette: objet | légende]   [image: /x.jpg | légende]
     [bouton: #page | texte]
   Les modèles 3D viennent du moteur du wiki (wiki3d.js) : objets de Create, coffres (coffres3d.js).
   Chaque vue ne tourne que quand elle est à l'écran. Chargé après app.js et progression.js. */
"use strict";
(() => {
  const reduit = () => (typeof calme === "function" ? calme() : false);
  const NOMS_RARETE = { commun: "Commun", rare: "Rare", epique: "Épique", legendaire: "Légendaire", mythique: "Mythique" };

  // les vues 3D ne se créent qu'à l'approche de l'écran (un article peut en avoir beaucoup)
  const enAttente = new Map();
  const observateur = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting || !enAttente.has(e.target)) continue;
      const f = enAttente.get(e.target);
      enAttente.delete(e.target);
      observateur.unobserve(e.target);
      try { f(); } catch (err) { console.warn("article 3D", err); }
    }
  }, { rootMargin: "200px" });
  const plusTard = (elt, f) => { enAttente.set(elt, f); observateur.observe(elt); };

  /** Une vue 3D d'un modèle du wiki, qui tourne doucement et s'anime au survol. */
  function vue3d(modele, taille = "moyen") {
    // « c:<id> » : un cosmétique (sa vignette en 3D), pas un modèle du wiki
    if (modele.startsWith("c:")) {
      const t = el("canvas", "art3d-toile art3d-vignette " + taille);
      t.width = 120;
      t.height = 135;
      plusTard(t, async () => {
        const d = await chargerCosmetiques();
        const c = (d.cosmetiques || []).find((x) => x.id === modele.slice(2));
        if (c) dessinerVignette(t, c);
      });
      return t;
    }
    const c = el("canvas", "art3d-toile " + taille);
    plusTard(c, () => {
      if (!window.WIKI3D) return;
      // les coffres s'entrouvrent au survol (coffres3d.js) ; les autres tournent
      const r = /^coffre-(commun|rare|epique|legendaire|mythique)$/.exec(modele);
      if (r && window.COFFRES3D) COFFRES3D.vue(c, r[1], { survol: c.parentElement || c, auto: !reduit(), zoom: 1.05 });
      else {
        const v = new WIKI3D.Vue(c, modele, { auto: !reduit(), glisser: true, zoom: 1.05 });
        c.addEventListener("pointerenter", () => v.survoler(true));
        c.addEventListener("pointerleave", () => v.survoler(false));
      }
    });
    return c;
  }
  const legende = (texte) => (texte ? el("figcaption", null, texte) : null);
  const figure = (cls, ...enfants) => {
    const f = el("figure", "art3d " + cls);
    f.append(...enfants.filter(Boolean));
    return f;
  };
  /** Un nom lisible pour un modèle (objet du wiki, coffre…). */
  function nomModele(id) {
    for (const m of window.WIKI_MODS || []) for (const c of m.chapitres) for (const o of c.objets) if (o.id === id || o.modele === id) return o.fr;
    const r = /^coffre-(\w+)$/.exec(id);
    if (r) return "Coffre " + (NOMS_RARETE[r[1]] || r[1]).toLowerCase();
    return (window.WIKI_VANILLE || {})[id]?.[0] || "";
  }

  const BLOCS = {
    "3d": ([modele], texte) => {
      const scene = el("div", "art3d-scene");
      scene.append(el("span", "art3d-halo"), vue3d(modele, "grand"));
      return figure("seul", scene, legende(texte));
    },
    "3d-rangee": (modeles, texte) => {
      const r = el("div", "art3d-rangee");
      modeles.forEach((m, i) => {
        const c = el("div", "art3d-objet");
        c.style.setProperty("--i", i);
        c.append(el("span", "art3d-halo"), vue3d(m), el("b", null, nomModele(m)));
        r.append(c);
      });
      return figure("rangee", r, legende(texte));
    },
    coffres: (_, texte) => {
      const r = el("div", "art3d-rangee coffres");
      ["commun", "rare", "epique", "legendaire", "mythique"].forEach((k, i) => {
        const c = el("div", "art3d-objet rarete-" + k);
        c.style.setProperty("--i", i);
        c.append(el("span", "art3d-halo"), vue3d("coffre-" + k), el("b", null, NOMS_RARETE[k]));
        r.append(c);
      });
      return figure("rangee", r, legende(texte || "Les 5 coffres : passe la souris dessus pour les entrouvrir"));
    },
    medailles: (_, texte) => {
      const r = el("div", "art3d-medailles");
      const noms = { bronze: "Bronze", argent: "Argent", or: "Or", platine: "Platine", legendaire: "Légendaire" };
      Object.keys(noms).forEach((p, i) => {
        const c = el("div", "art3d-medaille palier-" + p);
        c.style.setProperty("--i", i);
        if (window.medailleSvg) c.append(medailleSvg(p, "obtenu"));
        c.append(el("b", null, noms[p]));
        r.append(c);
      });
      return figure("rangee", r, legende(texte || "Les 5 paliers de succès"));
    },
    cosmetiques: (ids, texte) => {
      const r = el("div", "art3d-rangee cosmetiques");
      const f = figure("rangee", r, legende(texte));
      plusTard(r, async () => {
        let d;
        try { d = await chargerCosmetiques(); } catch { return; }
        ids.forEach((id, i) => {
          const c = (d.cosmetiques || []).find((x) => x.id === id);
          if (!c) return;
          const carte = el("a", "art3d-objet cosmetique rarete-" + (c.rarete || "commun"));
          carte.href = "#cosmetiques";
          carte.style.setProperty("--i", i);
          const t = el("canvas");
          t.width = 120;
          t.height = 135;
          carte.append(el("span", "art3d-halo"), t, el("b", null, c.nom), el("span", "puce-rarete rarete-" + c.rarete, NOMS_RARETE[c.rarete] || ""));
          r.append(carte);
          try { dessinerVignette(t, c); } catch (e) { console.warn(e); }
        });
      });
      return f;
    },
    recette: ([id], texte) => {
      const r = window.WIKI_RECETTE ? WIKI_RECETTE(id) : null;
      if (!r) return null;
      const s = el("div", "art3d-recette");
      s.append(vue3d(id), r);
      return figure("recette", s, legende(texte));
    },
    image: ([src], texte) => {
      if (!/^\/[\w\-./]+\.(jpg|jpeg|png|webp|gif)$/i.test(src)) return null; // seulement des images du site
      const i = el("img");
      i.src = src;
      i.alt = texte || "";
      i.loading = "lazy";
      const cadre = el("div", "art3d-image");
      cadre.append(i);
      // l'image s'incline un peu vers la souris
      if (!reduit()) {
        cadre.addEventListener("pointermove", (e) => {
          const b = cadre.getBoundingClientRect();
          cadre.style.setProperty("--rx", `${((e.clientY - b.top) / b.height - 0.5) * -5}deg`);
          cadre.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 7}deg`);
        });
        cadre.addEventListener("pointerleave", () => { cadre.style.removeProperty("--rx"); cadre.style.removeProperty("--ry"); });
      }
      return figure("image", cadre, legende(texte));
    },
    bouton: ([lien], texte) => {
      if (!/^#[\w\-?=&.]*$/.test(lien)) return null; // seulement des pages du site
      const a = el("a", "bouton art3d-bouton", texte || "Voir");
      a.href = lien;
      const p = el("p", "art3d-action");
      p.append(a);
      return p;
    },
  };

  /** Un bloc « [type: a, b | légende] » → son élément, ou null si ce n'en est pas un. */
  window.blocArticle = (ligne) => {
    const m = /^\[([\w-]+)(?::\s*([^|\]]*))?(?:\|\s*([^\]]*))?\]$/.exec(ligne.trim());
    if (!m || !BLOCS[m[1].toLowerCase()]) return null;
    const args = (m[2] || "").split(",").map((x) => x.trim()).filter(Boolean);
    return BLOCS[m[1].toLowerCase()](args, (m[3] || "").trim());
  };

  /** La couverture d'un article dans la liste : ses modèles 3D, côte à côte. */
  window.couvertureArticle = (modeles) => {
    const c = el("div", "art3d-couverture");
    (modeles || []).slice(0, 3).forEach((m, i) => {
      const t = vue3d(m, "petit");
      t.style.setProperty("--i", i);
      c.append(t);
    });
    return c;
  };
})();
