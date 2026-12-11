// Site SparnaCraft : les pages légales. #legal?p=mentions (mentions légales), #legal?p=cgv
// (conditions générales de vente de la Boutique), #legal?p=confidentialite (données
// personnelles et cookies). Raccourcis : #mentions-legales, #cgv, #confidentialite.
//
// À REMPLIR par l'éditeur du site avant d'ouvrir les paiements en vrai (la loi l'exige) : l'objet
// EDITEUR ci-dessous. Tant qu'un champ est vide, la page affiche « à compléter » en jaune.
// Ces textes sont un modèle de départ, pas un avis juridique : à faire relire si possible.
"use strict";
(() => {
  const EDITEUR = {
    // la personne ou la structure qui édite le site et vend (micro-entreprise, association…)
    nom: "",
    statut: "", // ex. « Entrepreneur individuel (micro-entreprise) » ou « Association loi 1901 »
    adresse: "",
    email: "",
    siret: "", // ou numéro RNA pour une association
    tva: "", // « TVA non applicable, art. 293 B du CGI » en franchise de TVA
    directeur: "", // le directeur de la publication (en général la même personne)
    hebergeur: { nom: "", adresse: "", telephone: "" },
    // le médiateur de la consommation (obligatoire pour vendre à des particuliers)
    mediateur: { nom: "", site: "" },
  };
  const MAJ = "29 novembre 2026";

  /** Un champ de l'éditeur, ou « à compléter » bien visible s'il est vide. */
  const champ = (v, quoi) => (v ? v : `<mark class="legal-vide">[à compléter : ${quoi}]</mark>`);
  const E = EDITEUR;

  const PAGES = {
    mentions: {
      titre: "Mentions légales",
      sections: [
        ["Éditeur du site", `<p>${champ(E.nom, "nom ou raison sociale")}<br>${champ(E.statut, "statut juridique")}<br>${champ(E.adresse, "adresse")}<br>Contact : ${champ(E.email, "adresse e-mail")}<br>SIRET / RNA : ${champ(E.siret, "numéro SIRET ou RNA")}<br>${champ(E.tva, "mention de TVA")}</p>`],
        ["Directeur de la publication", `<p>${champ(E.directeur, "nom du directeur de la publication")}</p>`],
        ["Hébergeur", `<p>${champ(E.hebergeur.nom, "nom de l'hébergeur")}<br>${champ(E.hebergeur.adresse, "adresse de l'hébergeur")}<br>${champ(E.hebergeur.telephone, "téléphone de l'hébergeur")}</p>`],
        ["Minecraft", "<p>SparnaCraft est un serveur Minecraft <b>non officiel</b>. Il n'est ni approuvé, ni associé, ni lié à Mojang AB ou à Microsoft. « Minecraft » est une marque de Mojang AB. Les cosmétiques vendus sur ce site sont des créations originales de SparnaCraft et ne donnent aucun objet du jeu.</p>"],
        ["Propriété intellectuelle", "<p>Les textes, images, cosmétiques et modèles 3D du site sont la propriété de leurs auteurs. Toute reproduction sans accord est interdite.</p>"],
        ["Contact", `<p>Pour toute question, écris à ${champ(E.email, "adresse e-mail")} ou passe par le Discord du serveur.</p>`],
      ],
    },
    cgv: {
      titre: "Conditions générales de vente",
      sections: [
        ["1. Objet", `<p>Ces conditions s'appliquent aux achats faits dans la <a href="#boutique">Boutique</a> du site SparnaCraft, vendus par ${champ(E.nom, "nom de l'éditeur")} (voir les <a href="#legal?p=mentions">mentions légales</a>). Passer commande, c'est les accepter.</p>`],
        ["2. Ce qui est vendu", "<p>Des <b>contenus numériques</b> utilisables sur le compte SparnaCraft de l'acheteur, sur le site et sur le serveur :</p><ul><li><b>Le Club SparnaCraft</b> : un abonnement mensuel, sans engagement, qui donne les avantages décrits sur la Boutique tant qu'il est actif. Les pièces du Club gagnées par fidélité (les paliers affichés sur la Boutique) restent ensuite sur le compte.</li><li><b>Les grades</b> (Éclaireur, Aéronaute, Commandant) : des avantages pendant un an à partir de l'achat.</li><li><b>Les bundles</b> : des cosmétiques exclusifs, gardés pour toujours, et leurs bonus (Étoiles, coffres de cosmétiques).</li><li><b>Les Étoiles</b> : une monnaie du site, qui ne sert qu'à obtenir des cosmétiques et des styles. Elles ne s'échangent pas contre de l'argent ni contre des jetons du jeu.</li></ul><p>Aucun achat ne donne d'objet du jeu ni de jetons. Le détail de chaque offre est sur la Boutique au moment de la commande.</p>"],
        ["3. Prix", `<p>Les prix sont en euros, toutes taxes comprises. ${champ(E.tva, "mention de TVA")}. Le prix payé est celui affiché au moment de la commande. Les réductions affichées (Collection complète) se comparent au prix réel des offres vendues séparément.</p>`],
        ["4. Commande et paiement", "<p>Il faut un compte SparnaCraft. Le paiement se fait par carte bancaire ou PayPal sur la page sécurisée de <b>Stripe</b>. SparnaCraft ne voit jamais les données de carte ni de compte PayPal. La commande est confirmée quand Stripe valide le paiement.</p>"],
        ["4 bis. Mineurs", "<p>Un mineur ne peut acheter qu'avec l'accord d'un parent ou de son tuteur, qui reste responsable du paiement. Pour le <b>Club</b>, un abonnement qui se renouvelle chaque mois, l'acheteur confirme avant de payer, par une case à cocher, qu'il a 18 ans ou plus, ou que son parent (ou tuteur) est d'accord. Un parent qui découvre un abonnement pris sans son accord peut nous écrire : nous l'arrêtons tout de suite.</p>"],
        ["5. Livraison", "<p>L'achat arrive sur le compte <b>immédiatement</b> après la validation du paiement (au plus quelques minutes). Une notification le confirme sur le site.</p>"],
        ["6. Droit de rétractation", "<p>Il s'agit de contenus numériques fournis tout de suite. Avant de payer, l'acheteur demande expressément à les recevoir immédiatement et reconnaît <b>perdre son droit de rétractation</b> (article L221-28, 13° du Code de la consommation). En cas de problème (achat non reçu, double paiement), contacte-nous : nous trouverons une solution, remboursement compris.</p>"],
        ["7. Le Club : renouvellement et résiliation", "<p>L'abonnement au Club se renouvelle chaque mois, au même prix, à la date anniversaire. Il se <b>résilie à tout moment</b>, en un clic, avec le bouton « Gérer mon abonnement » de la Boutique. La résiliation prend effet à la fin du mois déjà payé : les avantages restent jusque-là. Aucun mois commencé n'est remboursé. Les pièces du Club se portent tant qu'on est membre ; les Étoiles et ce qui a été gagné dans les coffres restent acquis.</p>"],
        ["8. Fin d'un grade", "<p>Un grade dure un an. À la fin, ses avantages s'arrêtent ; les cosmétiques et les Étoiles reçus restent acquis.</p>"],
        ["9. Compte et règlement", "<p>Les achats sont liés au compte et ne se transfèrent pas. Un compte sanctionné pour non-respect du <a href=\"#reglement\">règlement</a> peut perdre l'accès au serveur ; dans ce cas, les achats ne sont pas remboursés, sauf si la loi l'exige.</p>"],
        ["10. Disponibilité", "<p>Nous faisons tout pour que le site et le serveur restent en ligne, sans pouvoir le garantir à 100 %. Si le service fermait définitivement, les abonnements en cours seraient arrêtés et ne seraient plus prélevés.</p>"],
        ["11. Litiges et médiation", `<p>En cas de souci, contacte-nous d'abord : ${champ(E.email, "adresse e-mail")}. Si aucune solution n'est trouvée, tu peux recourir gratuitement au médiateur de la consommation : ${champ(E.mediateur.nom, "nom du médiateur")} (${champ(E.mediateur.site, "site du médiateur")}). Ces conditions relèvent du droit français.</p>`],
      ],
    },
    confidentialite: {
      titre: "Données personnelles et cookies",
      sections: [
        ["Qui est responsable ?", `<p>${champ(E.nom, "nom de l'éditeur")}, joignable à ${champ(E.email, "adresse e-mail")}.</p>`],
        ["Ce que nous gardons", "<ul><li><b>Ton compte</b> : pseudo, mot de passe chiffré (ou le lien avec Google, Discord ou Microsoft si tu te connectes ainsi), adresse e-mail si tu la donnes.</li><li><b>Ta progression</b> : jetons, cosmétiques, coffres, succès, votes, temps de jeu.</li><li><b>Tes achats</b> : l'offre, le prix, la date, et l'identifiant de paiement chez Stripe. Jamais ta carte.</li></ul>"],
        ["Pourquoi", "<p>Faire marcher ton compte, le jeu et les achats (exécution du service), lutter contre la triche et la fraude (intérêt légitime), garder les factures (obligation légale, 10 ans pour les pièces comptables).</p>"],
        ["Avec qui", "<p><b>Stripe</b> traite les paiements (il est lui-même responsable des données de carte). Le fournisseur de connexion que tu choisis (Google, Discord, Microsoft) quand tu l'utilises. Personne d'autre : nous ne vendons aucune donnée.</p>"],
        ["Combien de temps", "<p>Tant que ton compte existe. Si tu le supprimes, tes données partent sous 30 jours, sauf les traces d'achat que la loi oblige à garder.</p>"],
        ["Tes droits", `<p>Tu peux demander à voir, corriger, exporter ou supprimer tes données, ou t'opposer à un traitement : écris à ${champ(E.email, "adresse e-mail")}. Tu peux aussi saisir la CNIL (cnil.fr).</p>`],
        ["Cookies", "<p>Le site ne pose <b>aucun cookie publicitaire ni de mesure d'audience</b>. Il garde seulement, dans ton navigateur, ta session et tes réglages (le son, par exemple) : c'est nécessaire au fonctionnement, sans consentement à demander. La page de paiement de Stripe utilise ses propres cookies, nécessaires au paiement et à la lutte contre la fraude.</p>"],
      ],
    },
  };

  RENDUS.legal = (params) => {
    const nom = params.get("p") || { "mentions-legales": "mentions", cgv: "cgv", confidentialite: "confidentialite" }[location.hash.slice(1).split("?")[0]] || "mentions";
    const doc = PAGES[nom] || PAGES.mentions;
    const zone = $("legal-contenu");
    const nav = el("nav", "legal-onglets");
    for (const [id, d] of Object.entries(PAGES)) {
      const a = el("a", id === nom ? "actif" : "", d.titre);
      a.href = "#legal?p=" + id;
      nav.append(a);
    }
    const art = el("article", "legal panneau");
    art.append(el("h1", null, doc.titre), el("p", "legal-maj", "Mise à jour : " + MAJ));
    for (const [t, html] of doc.sections) {
      const s = el("section");
      s.append(el("h2", null, t));
      const corps = el("div");
      corps.innerHTML = html; // textes écrits ici même
      s.append(corps);
      art.append(s);
    }
    zone.replaceChildren(nav, art);
  };
})();
