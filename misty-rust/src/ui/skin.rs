//! Onglet « Skin » de l'accueil : aperçu du personnage, changement de skin, choix de la cape.

use super::{dialogs, images, lancer, modele, App};
use crate::services::skins::{self, Profil};
use crate::services::{account, client, compte_serveur, loc};
use crate::{CapeItem, GenreItem, HomeState, SkinHistoryItem, SkinState, StyleItem};
use slint::{ComponentHandle, Image, Model};
use std::rc::Rc;
use std::sync::atomic::{AtomicU64, Ordering};

/// Incrémenté à chaque changement de session : les chargements en cours deviennent obsolètes.
static EPOQUE: AtomicU64 = AtomicU64::new(0);

/// UUID du compte dont le skin est chargé (ou en cours de chargement).
static DERNIER_COMPTE: std::sync::Mutex<String> = std::sync::Mutex::new(String::new());

/// Nombre de capes par ligne (doit correspondre à la largeur du panneau).
const COLONNES: usize = 4;


#[derive(Default)]
pub struct Etat {
    profil: Option<Profil>,
    /// PNG du skin actuellement porté par le compte
    skin_actuel: Vec<u8>,
    /// Image de chaque cape de `profil.capes`
    capes_img: Vec<Option<Vec<u8>>>,
    /// Textures des chapeaux et des ailes du serveur (`profil.chapeaux`, `profil.ailes`)
    chapeaux_img: Vec<Option<Vec<u8>>>,
    /// objets de dos (sacs, armes, ailes repliées) : texture posée sur le calque du corps
    ailes_img: Vec<Option<Vec<u8>>>,
    /// et, pour les vraies ailes, leur texture d'élytres
    elytres_img: Vec<Option<Vec<u8>>>,
    /// les modèles 3D des cosmétiques du serveur (par adresse), et leurs vignettes 3D (par id)
    modeles3d: std::collections::HashMap<String, skins::Modele3d>,
    vignettes3d: std::collections::HashMap<String, image::RgbaImage>,
    masques_img: Vec<Option<Vec<u8>>>,
    /// PNG choisi par l'utilisateur, pas encore envoyé
    fichier: Option<Vec<u8>>,
    /// Incremented at each 3D preview request, to drop outdated results
    generation: u64,
    /// Chargement du profil déjà lancé (évite de le faire deux fois)
    charge: bool,
    /// Cape confirmée par Mojang (id vide = aucune) et cape demandée par l'utilisateur
    cape_confirmee: String,
    cape_voulue: String,
    envoi_cape: bool,
    /// La limite de requêtes de Mojang est atteinte (remis à zéro dès qu'une réponse arrive)
    limite_signalee: bool,
    /// Le message d'information n'a pas encore été montré à l'utilisateur
    limite_a_montrer: bool,
    /// Le message de limite concerne l'envoi d'une cape (et non le chargement du profil)
    limite_cape: bool,
}

fn s(app: &App) -> SkinState<'_> {
    app.ui.global::<SkinState>()
}

pub fn installer(app: &Rc<App>) {
    let st = s(app);
    // aperçus des articles Misty, tirés de leur texture (comme les capes Mojang)
    if let Some(c) = skins::rendre_cape(skins::texture_misty()) {
        st.set_misty_cape(Image::from_rgba8(images::tampon(&c)));
    }
    if let Some(e) = skins::rendre_elytres(skins::texture_misty()) {
        st.set_misty_elytra(Image::from_rgba8(images::tampon(&e)));
    }
    if let Some(c) = skins::rendre_cape(skins::texture_early()) {
        st.set_misty_early_cape(Image::from_rgba8(images::tampon(&c)));
    }
    st.set_misty_cloudly(Image::from_rgba8(images::tampon(&skins::apercu_cloudly())));
    // les articles Misty équipés la dernière fois le sont toujours
    st.set_misty_equip(match client::cosmetique().as_str() {
        client::CAPE => 1,
        client::ELYTRES => 2,
        client::CAPE_EARLY => 3,
        _ => 0,
    });
    st.set_misty_hat(client::chapeau() == client::CLOUDLY);
    st.set_tag(client::tag().into());
    st.on_tag_changed(|tag| client::equiper_tag(&tag));
    verifier_early(app);
    st.set_misty_in_game(client::disponible());
    st.set_misty_mc(client::versions_texte().into());
    client::ecrire_lien();

    let a = app.clone();
    st.on_open(move || {
        // Premier affichage (ou compte changé) : on va chercher le skin et les capes
        if account::session().is_some() && a.skin.borrow().profil.is_none() {
            charger(&a); // no-op si le chargement est déjà en cours (préchargé)
        } else if account::session().is_none() {
            charger_serveur(&a);
        }
        montrer_limite(&a); // limite atteinte pendant le préchargement : on prévient maintenant
    });

    let a = app.clone();
    st.on_pick_file(move || {
        let a = a.clone();
        lancer(async move { choisir_fichier(&a).await });
    });

    let a = app.clone();
    st.on_slim_changed(move || afficher_personnage(&a));
    let a = app.clone();
    st.on_elytra_toggled(move || changer_tenue(&a));
    let a = app.clone();
    st.on_look_changed(move || changer_tenue(&a));

    let a = app.clone();
    st.on_walk_toggled(move || {
        if s(&a).get_walk() && s(&a).get_walk_frames().row_count() == 0 {
            rendre_marche(&a);
        }
    });

    let a = app.clone();
    st.on_apply(move || {
        let a = a.clone();
        lancer(async move { appliquer(&a).await });
    });

    let a = app.clone();
    st.on_history_picked(move |id| reprendre_historique(&a, &id));
    afficher_historique(app);

    // chapeaux, masques et ailes du serveur
    let a = app.clone();
    st.on_select_hat(move |id| {
        let a = a.clone();
        lancer(async move { changer_cosmetique(&a, "chapeau", id.to_string()).await });
    });
    // l'aide « par-dessus l'armure » : la page du site qui le montre en 3D
    let a = app.clone();
    st.on_armor_help_site(move || {
        let a = a.clone();
        lancer(async move {
            let adresse = a.bg(compte_serveur::adresse_site()).await;
            crate::services::system_info::ouvrir(&format!("{}/#cosmetiques?aide=armure", adresse.trim_end_matches('/')));
        });
    });
    // le menu de tri des cosmétiques : la liste se refait tout de suite
    let a = app.clone();
    st.on_filters_changed(move || afficher_capes(&a));
    let a = app.clone();
    st.on_over_armor_toggled(move |actif| {
        let a = a.clone();
        lancer(async move {
            s(&a).set_over_armor(actif);
            if let Err(e) = a.bg(async move { compte_serveur::changer_sur_armure(actif).await }).await {
                s(&a).set_over_armor(!actif);
                dialogs::erreur(&a, &loc::t("Cos_Armure"), &e.to_string()).await;
            }
        });
    });
    let a = app.clone();
    st.on_style_picked(move |type_, id| {
        let a = a.clone();
        lancer(async move { changer_style(&a, type_.to_string(), id.to_string()).await });
    });
    let a = app.clone();
    st.on_select_mask(move |id| {
        let a = a.clone();
        lancer(async move { changer_cosmetique(&a, "masque", id.to_string()).await });
    });
    let a = app.clone();
    st.on_select_wings(move |id| {
        // retirer son objet de dos ne doit pas faire réapparaître les élytres Misty qu'il cachait :
        // on les déséquipe aussi (le dos reste vide)
        if id.is_empty() && s(&a).get_misty_equip() == 2 {
            s(&a).set_misty_equip(0);
            changer_tenue(&a);
        }
        let a = a.clone();
        lancer(async move { changer_cosmetique(&a, "ailes", id.to_string()).await });
    });
    let a = app.clone();
    st.on_select_cape(move |id| {
        let a = a.clone();
        let id = id.to_string();
        lancer(async move { changer_cape(&a, id).await });
    });
    // un clic sur le personnage : la liste de ce qu'on peut porter à cet endroit s'affiche sur le
    // côté (tête : chapeaux ; dos, corps, cape : capes ; élytres : ailes) et la caméra s'y tourne
    let a = app.clone();
    st.on_pick(move |u, v| {
        let Some(emplacement) = super::studio::partie(u, v).and_then(super::studio::emplacement) else { return };
        let st = s(&a);
        st.set_popup(emplacement);
        st.set_category(emplacement);
        st.set_focus(true);
        st.set_focus_count(st.get_focus_count() + 1);
    });
    // la souris survole le personnage : la partie qu'on peut cliquer s'illumine, et son nom s'affiche
    let a = app.clone();
    st.on_hover(move |u, v| {
        let place = super::studio::survoler(u, v);
        let st = s(&a);
        if st.get_hover_slot() != place {
            st.set_hover_slot(place);
        }
    });
}

/// Texture du cosmétique du serveur porté dans cette liste (chapeaux ou ailes), s'il est chargé.
/// Un cosmétique qui a un modèle 3D n'est pas dessiné sur le skin : c'est son modèle qu'on montre.
fn porte(liste: &[skins::Cape], images: &[Option<Vec<u8>>]) -> Option<Vec<u8>> {
    liste.iter().position(|c| c.active && c.modele.is_empty()).and_then(|i| images.get(i).cloned().flatten())
}

/// Les modèles 3D des cosmétiques portés (chapeau, masque sauf sous un casque, objet de dos).
fn modeles_portes(app: &App) -> Vec<skins::Modele3d> {
    let e = app.skin.borrow();
    let Some(p) = e.profil.as_ref() else { return Vec::new() };
    let casque = p.chapeaux.iter().any(|c| c.active && c.visage);
    let mut listes = vec![&p.chapeaux, &p.ailes];
    if !casque {
        listes.push(&p.masques);
    }
    listes
        .into_iter()
        .filter_map(|l| l.iter().find(|c| c.active && !c.modele.is_empty()))
        .filter_map(|c| {
            let mut m = e.modeles3d.get(&c.modele).cloned()?;
            // un masque monté ou descendu par le joueur : toutes ses boîtes décalées d'autant
            if c.hauteur != 0 {
                let dy = c.hauteur as f32;
                for p in m.parties.iter_mut() {
                    for (a, b, _) in p.cubes.iter_mut() {
                        a[1] += dy;
                        b[1] += dy;
                    }
                }
            }
            Some(m)
        })
        .collect()
}

/// Ce qui est posé sur la tête, dans l'ordre : le chapeau, puis le masque (pas sous un casque
/// qui couvre le visage, comme en jeu).
fn coiffure(app: &App) -> Vec<Vec<u8>> {
    let e = app.skin.borrow();
    let Some(p) = e.profil.as_ref() else { return Vec::new() };
    let casque = p.chapeaux.iter().any(|c| c.active && c.visage);
    let mut poses: Vec<Vec<u8>> = porte(&p.chapeaux, &e.chapeaux_img).into_iter().collect();
    if !casque {
        poses.extend(porte(&p.masques, &e.masques_img));
    }
    poses
}

/// Le skin montré (fichier choisi, sinon celui du compte, sinon Steve), coiffé du chapeau et du masque portés.
fn skin_montre(app: &App) -> Vec<u8> {
    let poses = coiffure(app);
    let mut png = {
        let e = app.skin.borrow();
        e.fichier.clone().unwrap_or_else(|| e.skin_actuel.clone())
    };
    if png.is_empty() {
        png = include_bytes!("../../assets/steve.png").to_vec();
    }
    // ce qui se porte dans le dos, sur le calque du corps
    let dos = {
        let e = app.skin.borrow();
        e.profil.as_ref().and_then(|p| porte(&p.ailes, &e.ailes_img))
    };
    if let Some(d) = dos {
        if let Some(avec) = skins::poser_dos(&png, &d) {
            png = avec;
        }
    }
    for p in poses {
        if let Some(coiffe) = skins::poser_chapeau(&png, &p) {
            png = coiffe;
        }
    }
    png
}

/// Cape et élytres affichées : l'article Misty essayé, sinon la cape portée (si elle est montrée) ;
/// avec de vraies ailes du serveur portées, leur dessin va sur les élytres.
fn tenue(app: &App) -> (Option<Vec<u8>>, bool) {
    let (cape, elytres) = tenue_cape(app);
    if elytres && s(app).get_misty_equip() == 0 {
        let ailes = {
            let e = app.skin.borrow();
            e.profil.as_ref().and_then(|p| porte(&p.ailes, &e.elytres_img))
        };
        if let Some(a) = ailes {
            if let Some(t) = skins::combiner_ailes(cape.as_deref(), &a) {
                return (Some(t), true);
            }
        }
    }
    (cape, elytres)
}

fn tenue_cape(app: &App) -> (Option<Vec<u8>>, bool) {
    let st = s(app);
    match st.get_misty_equip() {
        // plus d'élytres dans les aperçus (sauf l'objet « Élytres Misty », porté pour de vrai)
        1 => (Some(skins::texture_misty().to_vec()), false),
        // plus d'élytres dans les aperçus : même les élytres Misty s'y montrent comme une cape
        2 => (Some(skins::texture_misty().to_vec()), false),
        3 => (Some(skins::texture_early().to_vec()), false),
        _ => {
            let cape = if st.get_show_cape() {
                let e = app.skin.borrow();
                e.profil.as_ref().and_then(|p| p.capes.iter().position(|c| c.active)).and_then(|i| e.capes_img.get(i).cloned().flatten())
            } else {
                None
            };
            (cape, false)
        }
    }
}

/// La cape early player : demandée au site pour le compte Microsoft connecté (sans compte : non).
fn verifier_early(app: &Rc<App>) {
    let Some(uuid) = account::session().map(|s| s.uuid) else {
        s(app).set_misty_early(false);
        return;
    };
    let a = app.clone();
    lancer(async move {
        let early = client::early(&uuid).await;
        s(&a).set_misty_early(early);
    });
}

/// Changement de tenue (cape montrée ou non, élytres, article Misty) : on recalcule le personnage.
fn changer_tenue(app: &Rc<App>) {
    let st = s(app);
    // l'article Misty choisi est équipé : Misty Client le montre en jeu
    client::equiper(match st.get_misty_equip() {
        1 => client::CAPE,
        2 => client::ELYTRES,
        3 => client::CAPE_EARLY,
        _ => "",
    });
    client::equiper_chapeau(if st.get_misty_hat() { client::CLOUDLY } else { "" });
    // Sans skin et sans rien d'essayé : Steve tel quel
    if account::session().is_none() && app.skin.borrow().skin_actuel.is_empty() && st.get_misty_equip() == 0 && !st.get_elytra() {
        afficher_steve(app, false);
    } else {
        afficher_personnage(app);
    }
}

/// Sans compte Microsoft : le skin et les capes viennent du serveur (compte serveur, ou en solo le
/// compte du même pseudo), affichés comme un profil Mojang. Serveur injoignable : Steve.
fn charger_serveur(app: &Rc<App>) {
    let epoque = EPOQUE.load(Ordering::SeqCst);
    let uuid = super::home::uuid_skin(app);
    let a = app.clone();
    lancer(async move {
        let charge = a
            .bg(async move {
                let profil = compte_serveur::profil_skin(&uuid).await?;
                Some(rassembler(profil).await)
            })
            .await;
        if EPOQUE.load(Ordering::SeqCst) != epoque || account::session().is_some() {
            return;
        }
        match charge {
            // pas de skin sur le serveur : Steve, avec la cape portée s'il y en a une
            Some(c) => {
                afficher_charge(&a, c, epoque).await;
            }
            None => {
                a.skin.borrow_mut().skin_actuel.clear();
                afficher_steve(&a, false);
            }
        }
    });
}

/// Connexion / déconnexion : on repart de zéro.
pub fn session_changee(app: &Rc<App>) {
    // Même compte et déjà chargé (ou en cours) : on ne redemande pas tout à Mojang
    let uuid = account::session().map(|s| s.uuid).unwrap_or_default();
    {
        let mut dernier = DERNIER_COMPTE.lock().unwrap();
        if !uuid.is_empty() && *dernier == uuid && app.skin.borrow().charge {
            return;
        }
        *dernier = uuid;
    }
    EPOQUE.fetch_add(1, Ordering::SeqCst);
    *app.skin.borrow_mut() = Etat::default();
    let st = s(app);
    st.set_has_figure(false);
    st.set_frames(modele(Vec::new()));
    st.set_capes(modele(Vec::new()));
    st.set_has_file(false);
    st.set_file_name("".into());
    st.set_info("".into());
    st.set_loading(false);
    if account::session().is_some() {
        charger(app); // préchargé : l'onglet Skin s'ouvre déjà prêt
    } else {
        charger_serveur(app);
    }
}

/// Pas de compte connecté : on montre Steve en entier (skin par défaut de Minecraft).
/// orce : même avec un compte connecté (secours quand rien d'autre n'est disponible).
fn afficher_steve(app: &Rc<App>, force: bool) {
    super::studio::definir(include_bytes!("../../assets/steve.png"), false, None, false, Vec::new());
    let generation = {
        let mut e = app.skin.borrow_mut();
        e.generation += 1;
        e.generation
    };
    let a = app.clone();
    lancer(async move {
        let vues = a.bloquant(|| skins::steve_tour().cloned()).await;
        if a.skin.borrow().generation != generation || (!force && account::session().is_some()) {
            return;
        }
        let st = s(&a);
        st.set_has_figure(vues.is_some());
        let images: Vec<Image> = vues.unwrap_or_default().iter().map(|v| Image::from_rgba8(images::tampon(v))).collect();
        st.set_frames(modele(images));
    });
}

pub fn langue_changee(app: &Rc<App>) {
    afficher_capes(app);
}

// ───────────────────────── Chargement ─────────────────────────

/// Ce qu'il faut pour afficher le personnage : le profil, le skin et la cape portée.
struct Charge {
    profil: Profil,
    skin: Vec<u8>,
    cape_active: Option<(usize, Vec<u8>)>,
}

/// Skin et cape portée d'un profil connu (relus sur le disque si on les a déjà eus).
async fn rassembler(profil: Profil) -> Charge {
    let skin = async {
        if profil.skin_url.is_empty() {
            Vec::new()
        } else {
            skins::telecharger(&profil.skin_url).await.unwrap_or_default()
        }
    };
    let cape = async {
        let i = profil.capes.iter().position(|c| c.active)?;
        skins::telecharger(&profil.capes[i].url).await.ok().map(|o| (i, o))
    };
    let (skin, cape_active) = futures::join!(skin, cape);
    Charge { profil, skin, cape_active }
}

/// Profil actuel demandé à Mojang.
async fn recuperer() -> anyhow::Result<Charge> {
    Ok(rassembler(skins::profil().await?).await)
}

/// Les autres capes (vignettes), sans bloquer l'affichage du personnage.
async fn recuperer_autres_capes(profil: Profil) -> Vec<Option<Vec<u8>>> {
    let telechargements = profil.capes.iter().map(|c| async move {
        if c.active {
            None
        } else {
            skins::telecharger(&c.url).await.ok()
        }
    });
    futures::future::join_all(telechargements).await
}

/// Les textures d'une liste de cosmétiques du serveur (toutes à la fois).
async fn textures(liste: &[skins::Cape]) -> Vec<Option<Vec<u8>>> {
    futures::future::join_all(liste.iter().map(|c| async move { skins::telecharger(&c.url).await.ok() })).await
}

/// Les textures d'élytres des vraies ailes d'une liste d'objets de dos (None pour les autres).
async fn textures_elytres(liste: &[skins::Cape]) -> Vec<Option<Vec<u8>>> {
    futures::future::join_all(liste.iter().map(|c| async move {
        if c.elytres.is_empty() {
            None
        } else {
            skins::telecharger(&c.elytres).await.ok()
        }
    }))
    .await
}

/// Affiche un profil (dernier connu ou réponse de Mojang). Renvoie false si le compte a changé entre-temps.
async fn afficher_charge(app: &Rc<App>, c: Charge, epoque: u64) -> bool {
    if EPOQUE.load(Ordering::SeqCst) != epoque {
        return false;
    }
    // Une cape vient d'être choisie et part chez Mojang : on ne l'écrase pas
    if app.skin.borrow().envoi_cape {
        return true;
    }
    let st = s(app);
    let profil = c.profil.clone();
    if let Some(tete) = skins::rendre_tete(&c.skin) {
        let home = app.ui.global::<HomeState>();
        home.set_has_avatar(true);
        home.set_avatar(Image::from_rgba8(images::tampon(&tete)));
    }
    {
        let mut e = app.skin.borrow_mut();
        if e.fichier.is_none() {
            st.set_slim(c.profil.fin);
        }
        e.skin_actuel = c.skin;
        if !e.skin_actuel.is_empty() {
            skins::ajouter_historique(&e.skin_actuel, c.profil.fin);
        }
        e.capes_img = vec![None; profil.capes.len()];
        if let Some((i, octets)) = c.cape_active {
            e.capes_img[i] = Some(octets);
        }
        if e.chapeaux_img.len() != profil.chapeaux.len() {
            e.chapeaux_img = vec![None; profil.chapeaux.len()];
        }
        if e.ailes_img.len() != profil.ailes.len() {
            e.ailes_img = vec![None; profil.ailes.len()];
            e.elytres_img = vec![None; profil.ailes.len()];
        }
        if e.masques_img.len() != profil.masques.len() {
            e.masques_img = vec![None; profil.masques.len()];
        }
        e.cape_confirmee = profil.capes.iter().find(|x| x.active).map(|x| x.id.clone()).unwrap_or_default();
        e.cape_voulue = e.cape_confirmee.clone();
        e.profil = Some(c.profil);
    }
    afficher_personnage(app);
    afficher_capes(app);
    afficher_historique(app);
    st.set_loading(false);

    // Les vignettes des autres capes arrivent après, puis les chapeaux et les ailes du serveur
    let (chapeaux, ailes, masques) = (profil.chapeaux.clone(), profil.ailes.clone(), profil.masques.clone());
    let autres = app.bg(recuperer_autres_capes(profil)).await;
    if EPOQUE.load(Ordering::SeqCst) != epoque {
        return false;
    }
    {
        let mut e = app.skin.borrow_mut();
        for (i, octets) in autres.into_iter().enumerate() {
            if octets.is_some() && i < e.capes_img.len() {
                e.capes_img[i] = octets;
            }
        }
    }
    afficher_capes(app);
    if !chapeaux.is_empty() || !ailes.is_empty() || !masques.is_empty() {
        let (images_chapeaux, images_ailes, images_masques, images_elytres) = app.bg(async move { futures::join!(textures(&chapeaux), textures(&ailes), textures(&masques), textures_elytres(&ailes)) }).await;
        if EPOQUE.load(Ordering::SeqCst) != epoque {
            return false;
        }
        {
            let mut e = app.skin.borrow_mut();
            e.chapeaux_img = images_chapeaux;
            e.ailes_img = images_ailes;
            e.elytres_img = images_elytres;
            e.masques_img = images_masques;
        }
        afficher_capes(app);
        afficher_personnage(app); // le chapeau et les ailes portés apparaissent
        charger_modeles3d(app, epoque).await;
    }
    true
}

/// Les modèles 3D des cosmétiques du serveur (téléchargés une fois), puis leurs vignettes 3D,
/// calculées en arrière-plan ; le personnage met ses cosmétiques portés en 3D dès qu'ils arrivent.
async fn charger_modeles3d(app: &Rc<App>, epoque: u64) {
    let manquants: Vec<(String, String)> = {
        let e = app.skin.borrow();
        let Some(p) = e.profil.as_ref() else { return };
        p.chapeaux.iter().chain(&p.masques).chain(&p.ailes).filter(|c| !c.modele.is_empty() && !e.vignettes3d.contains_key(&c.id)).map(|c| (c.id.clone(), c.modele.clone())).collect()
    };
    if manquants.is_empty() {
        return;
    }
    let deja: std::collections::HashMap<String, skins::Modele3d> = app.skin.borrow().modeles3d.clone();
    let liste = manquants.clone();
    let modeles: Vec<(String, String, Option<skins::Modele3d>)> = app
        .bg(async move {
            futures::future::join_all(liste.into_iter().map(|(id, url)| {
                let connu = deja.get(&url).cloned();
                async move {
                    let m = match connu {
                        Some(m) => Some(m),
                        None => skins::telecharger(&url).await.ok().and_then(|o| skins::lire_modele(&o)),
                    };
                    (id, url, m)
                }
            }))
            .await
        })
        .await;
    if EPOQUE.load(Ordering::SeqCst) != epoque {
        return;
    }
    {
        let mut e = app.skin.borrow_mut();
        for (_, url, m) in &modeles {
            if let Some(m) = m {
                e.modeles3d.insert(url.clone(), m.clone());
            }
        }
    }
    afficher_personnage(app); // les cosmétiques portés, en 3D
    let a_calculer: Vec<(String, skins::Modele3d)> = modeles.into_iter().filter_map(|(id, _, m)| m.map(|m| (id, m))).collect();
    let vignettes = app.bloquant(move || a_calculer.iter().filter_map(|(id, m)| skins::rendre_vignette_3d(m).map(|v| (id.clone(), v))).collect::<Vec<_>>()).await;
    if EPOQUE.load(Ordering::SeqCst) != epoque {
        return;
    }
    app.skin.borrow_mut().vignettes3d.extend(vignettes);
    afficher_capes(app);
}

/// Mojang limite les demandes : on le dit à l'utilisateur (une fois par épisode).
fn signaler_limite(app: &Rc<App>) {
    {
        let mut e = app.skin.borrow_mut();
        if e.limite_signalee {
            return;
        }
        e.limite_signalee = true;
        e.limite_a_montrer = true;
    }
    montrer_limite(app);
}

/// Montre le message si l'utilisateur regarde l'onglet Skin (sinon il attend qu'il l'ouvre).
fn montrer_limite(app: &Rc<App>) {
    let regarde = s(app).get_tab() == 1 && app.ui.global::<crate::AppState>().get_page() == 0;
    if !regarde || !std::mem::take(&mut app.skin.borrow_mut().limite_a_montrer) {
        return;
    }
    let a = app.clone();
    let texte = if std::mem::take(&mut app.skin.borrow_mut().limite_cape) { loc::t("Skin_LimiteCape_Popup") } else { loc::t("Skin_Limite_Popup") };
    lancer(async move { dialogs::info(&a, &loc::t("Skin_Limite_Titre"), &texte).await });
}

/// Charge le skin et les capes : d'abord le dernier profil connu (disque), puis Mojang.
/// Si Mojang refuse (limite de requêtes) ou ne répond pas, on garde l'affichage et on réessaie
/// tout seul, en patientant de plus en plus longtemps, jusqu'à confirmer la configuration.
fn charger(app: &Rc<App>) {
    {
        let mut e = app.skin.borrow_mut();
        if e.charge {
            return;
        }
        e.charge = true;
    }
    let epoque = EPOQUE.load(Ordering::SeqCst);
    let a = app.clone();
    lancer(async move {
        let st = s(&a);
        st.set_loading(true);
        st.set_info("".into());
        let uuid = account::session().map(|s| s.uuid).unwrap_or_default();

        // 1. Dernier skin connu : affiché tout de suite, sans aucune demande à Mojang
        let mut affiche = false;
        if let Some(p) = skins::profil_en_cache(&uuid) {
            let c = a.bg(rassembler(p)).await;
            affiche = afficher_charge(&a, c, epoque).await;
            if EPOQUE.load(Ordering::SeqCst) != epoque {
                return;
            }
        }

        // 2. Profil réel chez Mojang
        let mut essai = 0usize;
        loop {
            let resultat = a.bg(recuperer()).await;
            if EPOQUE.load(Ordering::SeqCst) != epoque {
                return; // le compte a changé entre-temps
            }
            match resultat {
                Ok(c) => {
                    skins::enregistrer_profil(&uuid, &c.profil);
                    {
                        let mut e = a.skin.borrow_mut();
                        e.limite_signalee = false;
                        e.limite_a_montrer = false;
                    }
                    st.set_info("".into());
                    afficher_charge(&a, c, epoque).await; // confirme (ou corrige) ce qui était affiché
                    return;
                }
                Err(e) => {
                    let limite = e.downcast_ref::<skins::Limite>().map(|l| l.attente);
                    if limite.is_some() {
                        signaler_limite(&a);
                    }
                    let message = if limite.is_some() { loc::t("Skin_Limite") } else { loc::tf("Skin_ErreurChargement", &[&e]) };
                    st.set_info(message.into());
                    if !affiche {
                        st.set_loading(false);
                        afficher_steve(&a, true); // rien en mémoire : Steve en attendant
                    }
                    essai += 1;
                    if essai > 8 {
                        a.skin.borrow_mut().charge = false; // on réessaiera à la prochaine ouverture
                        return;
                    }
                    let attente = limite.filter(|&n| n > 0).unwrap_or(match essai {
                        1 => 5,
                        2 => 10,
                        3 => 20,
                        4 => 40,
                        _ => 60,
                    });
                    let attente = attente.clamp(2, 120);
                    a.bg(async move { tokio::time::sleep(std::time::Duration::from_secs(attente)).await }).await;
                    if EPOQUE.load(Ordering::SeqCst) != epoque {
                        return;
                    }
                }
            }
        }
    });
}
/// Preview in 3D: the chosen skin if any, otherwise the current skin, with the equipped cape.
/// Calcule les images de la marche (en arrière-plan) pour le skin et la cape affichés.
fn rendre_marche(app: &Rc<App>) {
    let fin = s(app).get_slim();
    let (cape, elytres) = tenue(app);
    let png = skin_montre(app);
    let generation = app.skin.borrow().generation;
    let a = app.clone();
    lancer(async move {
        let vues = a.bloquant(move || skins::rendre_marche(&png, fin, cape.as_deref(), elytres)).await;
        if a.skin.borrow().generation != generation {
            return;
        }
        if let Some(vues) = vues {
            let images: Vec<Image> = vues.iter().map(|v| Image::from_rgba8(images::tampon(v))).collect();
            s(&a).set_walk_frames(modele(images));
        }
    });
}

fn afficher_personnage(app: &Rc<App>) {
    s(app).set_walk_frames(modele(Vec::new()));
    let fin = s(app).get_slim();
    let (cape, elytres) = tenue(app);
    // pas de compte : Steve (pour essayer la cape ou les élytres) ; le chapeau porté est posé dessus
    let png = skin_montre(app);
    let generation = {
        let mut e = app.skin.borrow_mut();
        e.generation += 1;
        e.generation
    };
    // studio en direct : il dessine tout de suite le nouveau personnage
    super::studio::definir(&png, fin, cape.as_deref(), elytres, modeles_portes(app));
    let a = app.clone();
    lancer(async move {
        // 1. La face seule, affichée tout de suite (le personnage ne tourne pas encore)
        let st = s(&a);
        // Déjà un personnage affiché (changement de cape...) : on le garde jusqu'à la fin du calcul
        if !st.get_has_figure() {
            let (png2, cape2) = (png.clone(), cape.clone());
            let face = a.bloquant(move || skins::rendre_vues(&png2, fin, cape2.as_deref(), &[0])).await;
            if a.skin.borrow().generation != generation {
                return; // a newer preview was requested meanwhile
            }
            match face.and_then(|mut v| v.pop()) {
                Some(v) => {
                    let image = Image::from_rgba8(images::tampon(&v));
                    st.set_has_figure(true);
                    st.set_frames(modele(vec![image; skins::IMAGES_TOUR]));
                }
                None => {
                    st.set_has_figure(false);
                    return;
                }
            }
        }
        // 2. Le tour complet (calculé sur tous les cœurs)
        let vues = a.bloquant(move || skins::rendre_tour_elytres(&png, fin, cape.as_deref(), elytres)).await;
        if a.skin.borrow().generation != generation {
            return;
        }
        if let Some(vues) = vues {
            let images: Vec<Image> = vues.iter().map(|v| Image::from_rgba8(images::tampon(v))).collect();
            st.set_frames(modele(images));
            if st.get_walk() {
                rendre_marche(&a);
            }
        }
    });
}

/// Les cases d'une liste de cosmétiques : l'aperçu (en 3D s'il a un modèle, sinon tiré de sa
/// texture), porté, verrouillé, rareté.
fn cases(liste: &[skins::Cape], textures: &[Option<Vec<u8>>], apercu: fn(&[u8]) -> Option<image::RgbaImage>, vignettes: &std::collections::HashMap<String, image::RgbaImage>) -> Vec<CapeItem> {
    liste
        .iter()
        .enumerate()
        .map(|(i, c)| {
            let image = match vignettes.get(&c.id) {
                Some(v) => Some(Image::from_rgba8(images::tampon(v))),
                None => textures.get(i).cloned().flatten().and_then(|o| apercu(&o)).map(|i| Image::from_rgba8(images::tampon(&i))),
            };
            CapeItem {
                id: c.id.clone().into(),
                name: c.nom.clone().into(),
                has_image: image.is_some(),
                image: image.unwrap_or_default(),
                active: c.active,
                locked: c.verrouillee,
                rarity: c.rarete.clone().into(),
                col: 0,
                row: 0,
            }
        })
        .collect()
}

/// Les styles du cosmétique porté de cette liste, et le nom du style choisi.
fn styles_portes(liste: &[skins::Cape]) -> (Vec<StyleItem>, String) {
    let Some(c) = liste.iter().find(|c| c.active && !c.verrouillee) else { return (Vec::new(), String::new()) };
    let couleur = |h: &str| {
        let v = u32::from_str_radix(h.trim_start_matches('#'), 16).unwrap_or(0x888888);
        slint::Color::from_rgb_u8((v >> 16) as u8, (v >> 8) as u8, v as u8)
    };
    let items = c
        .styles
        .iter()
        .map(|s| StyleItem {
            id: s.id.clone().into(),
            name: s.nom.clone().into(),
            color: couleur(&s.teinte),
            active: s.id == c.style,
            locked: !s.possede,
            label: if s.acces == "jetons" { s.prix.to_string() } else { loc::t("Cos_Style_Vote") }.into(),
        })
        .collect();
    let nom = c.styles.iter().find(|s| s.id == c.style).map(|s| s.nom.clone()).unwrap_or_default();
    (items, nom)
}

/// Un style choisi dans le Skin : il se voit tout de suite sur le personnage, puis il est
/// enregistré sur le serveur (il se voit en jeu). Un style verrouillé : on dit comment l'avoir.
async fn changer_style(app: &Rc<App>, type_: String, id: String) {
    let choix = {
        let mut e = app.skin.borrow_mut();
        let Some(p) = e.profil.as_mut() else { return };
        let Some(c) = liste_de(p, &type_).iter_mut().find(|c| c.active) else { return };
        let Some(s) = c.styles.iter().find(|s| s.id == id).cloned() else { return };
        if c.style == id {
            return;
        }
        if !s.possede {
            Err(s)
        } else {
            c.style = id.clone();
            c.url = s.url.clone();
            if !s.modele.is_empty() {
                c.modele = s.modele.clone();
            }
            let cid = c.id.clone();
            // la vignette du cosmétique suit son style
            e.vignettes3d.remove(&cid);
            Ok(cid)
        }
    };
    let cid = match choix {
        Ok(cid) => cid,
        Err(s) => {
            let texte = if s.acces == "jetons" {
                loc::tf("Cos_Style_Jetons", &[&s.nom, &s.prix.to_string()])
            } else if !s.palier.is_empty() {
                loc::tf("Cos_Style_Palier", &[&s.nom, &s.palier])
            } else {
                loc::tf("Cos_Style_Votes", &[&s.nom])
            };
            let site = loc::t("Cos_Verrouillee_Site");
            if dialogs::confirmer(app, &loc::t("Cos_Style_Verrouille"), &texte, Some(&site), None, false).await {
                super::home::ouvrir_site(app).await;
            }
            return;
        }
    };
    afficher_capes(app);
    afficher_personnage(app);
    // le modèle du style (et sa vignette), téléchargés en arrière-plan
    charger_modeles3d(app, EPOQUE.load(Ordering::SeqCst)).await;
    let (i, s) = (cid.clone(), id.clone());
    if let Err(e) = app.bg(async move { compte_serveur::choisir_style(&i, &s).await }).await {
        dialogs::erreur(app, &loc::t("Cos_Style_Erreur"), &e.to_string()).await;
    }
}

/// Les genres des cosmétiques du serveur (serveur-auth/genres.js), dans l'ordre du menu de tri.
const GENRES: &[&str] = &["mangas", "series", "films", "heros", "jeux", "monde", "fantastique", "nature", "fetes", "style", "exclusifs"];
const RARETES: &[&str] = &["commun", "rare", "epique", "legendaire", "mythique"];
/// Les icônes des genres (tracés SVG 24 × 24, au trait), les mêmes que sur le site.
fn icone_genre(id: &str) -> &'static str {
    match id {
        "mangas" => "M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z",
        "series" => "M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M8 21h8 M9 2.5l3 3.5 3-3.5",
        "films" => "M3 9h18v11H3z M3 9l2.6-5 15 2.4L18 9 M8.5 4.5L7 8.6 M13.5 5.3L12 9",
        "heros" => "M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z M8.5 11.5h7",
        "jeux" => "M7 8h10a4 4 0 0 1 4 4.5l-.6 3.4a2.5 2.5 0 0 1-4.3 1.3L14.5 15h-5l-1.6 2.2a2.5 2.5 0 0 1-4.3-1.3L3 12.5A4 4 0 0 1 7 8z M7.5 11v3 M6 12.5h3",
        "monde" => "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0z M3.5 12h17 M12 3.5c2.6 2.5 3.8 5.3 3.8 8.5s-1.2 6-3.8 8.5c-2.6-2.5-3.8-5.3-3.8-8.5s1.2-6 3.8-8.5z",
        "fantastique" => "M12 2.5l4.5 6-4.5 13-4.5-13z M7.5 8.5h9",
        "nature" => "M5 19c0-8 5-13.5 14-14-.5 9-6 14-14 14z M5 19l8-8",
        "fetes" => "M4 9h16v11H4z M12 9v11 M4 13h16 M12 9c-1.5-3-5-4-5.5-1.5S10 9 12 9z M12 9c1.5-3 5-4 5.5-1.5S14 9 12 9z",
        "style" => "M4 15c0-5 3.6-9 8-9s8 4 8 9 M2.5 15h19 M12 6V4",
        "exclusifs" => "M6 4h12l3.5 5L12 20.5 2.5 9z M2.5 9h19 M9 4l3 16.5L15 4",
        _ => "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z",
    }
}

/// Le menu de tri du Skin : genre, rareté, ordre, seulement les miens.
struct Filtre {
    genre: String,
    rarete: String,
    tri: i32,
    miens: bool,
}

impl Filtre {
    fn lire(app: &Rc<App>) -> Self {
        let st = s(app);
        Filtre { genre: st.get_filter_genre().to_string(), rarete: st.get_filter_rarity().to_string(), tri: st.get_sort_order(), miens: st.get_filter_mine() }
    }
    /// Ce cosmétique passe-t-il les filtres (sans celui du genre si `sauf_genre`) ?
    fn garde(&self, c: &skins::Cape, sauf_genre: bool) -> bool {
        (sauf_genre || self.genre.is_empty() || c.genre == self.genre) && (self.rarete.is_empty() || c.rarete == self.rarete) && (!self.miens || !c.verrouillee)
    }
    /// Les cases de cette liste (dans le même ordre qu'elle) filtrées puis triées.
    fn appliquer(&self, liste: &[skins::Cape], cases: Vec<CapeItem>) -> Vec<CapeItem> {
        let rang = |r: &str| RARETES.iter().position(|x| *x == r).unwrap_or(0);
        let mut v: Vec<(usize, CapeItem)> = cases.into_iter().enumerate().filter(|(i, _)| liste.get(*i).is_some_and(|c| self.garde(c, false))).collect();
        match self.tri {
            1 => v.sort_by_key(|(i, _)| rang(&liste[*i].rarete)),
            2 => v.sort_by_key(|(i, _)| std::cmp::Reverse(rang(&liste[*i].rarete))),
            3 => v.sort_by_key(|(_, c)| c.name.to_lowercase()),
            _ => v.sort_by_key(|(i, _)| liste[*i].verrouillee),
        }
        v.into_iter().map(|(_, c)| c).collect()
    }
}

/// Les genres de la liste ouverte (avec leur nombre, selon les autres filtres), « Tous » en tête.
fn genres_de(liste: &[skins::Cape], f: &Filtre) -> Vec<GenreItem> {
    let serveur: Vec<&skins::Cape> = liste.iter().filter(|c| !c.rarete.is_empty()).collect();
    let tous = serveur.iter().filter(|c| f.garde(c, true)).count();
    let mut v = vec![GenreItem { id: "".into(), name: loc::t("Cos_Genre_Tous").into(), icon: icone_genre("").into(), count: tous as i32 }];
    for g in GENRES {
        let n = serveur.iter().filter(|c| c.genre == *g && f.garde(c, true)).count();
        if n > 0 || f.genre == *g {
            v.push(GenreItem { id: (*g).into(), name: loc::t(&format!("Cos_Genre_{g}")).into(), icon: icone_genre(g).into(), count: n as i32 });
        }
    }
    v
}

fn afficher_capes(app: &Rc<App>) {
    let e = app.skin.borrow();
    let Some(profil) = &e.profil else { return };
    // le menu de tri, sur la liste ouverte (capes, ailes, chapeaux, masques)
    let mut filtre = Filtre::lire(app);
    let ouverte: &[skins::Cape] = match s(app).get_popup() {
        0 => &profil.capes,
        1 => &profil.ailes,
        4 => &profil.masques,
        _ => &profil.chapeaux,
    };
    if !filtre.genre.is_empty() && !ouverte.iter().any(|c| c.genre == filtre.genre) {
        filtre.genre.clear();
        s(app).set_filter_genre("".into());
    }
    {
        let st = s(app);
        st.set_genres(modele(genres_de(ouverte, &filtre)));
        // le bouton du menu : « Genre » (toutes) ou le genre choisi, avec son icône
        st.set_genre_name(if filtre.genre.is_empty() { loc::t("Cos_Genre") } else { loc::t(&format!("Cos_Genre_{}", filtre.genre)) }.into());
        st.set_genre_icon(icone_genre(&filtre.genre).into());
        let serveur = ouverte.iter().filter(|c| !c.rarete.is_empty());
        st.set_filter_total(serveur.clone().count() as i32);
        st.set_filter_shown(serveur.filter(|c| filtre.garde(c, false)).count() as i32);
    }
    let aucune_active = !profil.capes.iter().any(|c| c.active);
    let mut elements = vec![CapeItem {
        id: "".into(),
        name: loc::t("Skin_AucuneCape").into(),
        image: Image::default(),
        has_image: false,
        active: aucune_active,
        locked: false,
        rarity: "".into(),
        col: 0,
        row: 0,
    }];
    let aucune = std::collections::HashMap::new();
    // la cape portée reste repérée même si le filtre la cache
    let toutes_capes = cases(&profil.capes, &e.capes_img, skins::rendre_cape, &aucune);
    let cape_portee_avant = toutes_capes.iter().find(|c| c.active).cloned();
    elements.extend(filtre.appliquer(&profil.capes, toutes_capes));
    // chapeaux et ailes du serveur (pas de « aucun » ici : la liste a déjà sa case « Aucun »)
    let chapeaux = cases(&profil.chapeaux, &e.chapeaux_img, skins::rendre_chapeau, &e.vignettes3d);
    let masques = cases(&profil.masques, &e.masques_img, skins::rendre_chapeau, &e.vignettes3d);
    let ailes = cases(&profil.ailes, &e.ailes_img, skins::rendre_dos, &e.vignettes3d);
    {
        let st = s(app);
        // le cosmétique porté de chaque liste : son nom et son image, pour les emplacements
        let porte = |liste: &[CapeItem]| liste.iter().find(|c| c.active).map(|c| (c.name.clone(), c.image.clone()));
        let (h, m, a) = (porte(&chapeaux), porte(&masques), porte(&ailes));
        st.set_hat_worn(h.is_some());
        st.set_mask_worn(m.is_some());
        st.set_wings_worn(a.is_some());
        let (hn, hi) = h.unwrap_or_default();
        let (mn, mi) = m.unwrap_or_default();
        let (an, ai) = a.unwrap_or_default();
        st.set_worn_hat(hn);
        st.set_worn_hat_image(hi);
        st.set_worn_mask(mn);
        st.set_worn_mask_image(mi);
        st.set_worn_wings(an);
        st.set_worn_wings_image(ai);
        // la liste, filtrée et triée par le menu de tri
        st.set_hats(modele(filtre.appliquer(&profil.chapeaux, chapeaux)));
        st.set_masks(modele(filtre.appliquer(&profil.masques, masques)));
        st.set_wings(modele(filtre.appliquer(&profil.ailes, ailes)));
        // les styles du chapeau, du masque et de l'objet de dos portés
        let (hs, hn) = styles_portes(&profil.chapeaux);
        let (ms, mn) = styles_portes(&profil.masques);
        let (ws, wn) = styles_portes(&profil.ailes);
        st.set_hat_styles(modele(hs));
        st.set_hat_style_name(hn.into());
        st.set_mask_styles(modele(ms));
        st.set_mask_style_name(mn.into());
        st.set_wings_styles(modele(ws));
        st.set_wings_style_name(wn.into());
        // par-dessus l'armure : avec un compte serveur (son choix est gardé sur le serveur)
        st.set_over_armor_available(compte_serveur::session().is_some());
        st.set_over_armor(compte_serveur::sur_armure());
    }
    for (i, el) in elements.iter_mut().enumerate() {
        el.col = (i % COLONNES) as i32;
        el.row = (i / COLONNES) as i32;
    }
    let lignes = elements.len().div_ceil(COLONNES).max(1) as i32;
    drop(e);
    let st = s(app);
    // la cape Mojang portée, pour l'emplacement « Cape » du studio
    let portee = cape_portee_avant.as_ref();
    st.set_worn_cape(portee.map(|c| c.name.clone()).unwrap_or_default());
    st.set_worn_cape_image(portee.map(|c| c.image.clone()).unwrap_or_default());
    st.set_cape_rows(lignes);
    st.set_capes(modele(elements));
}

// ───────────────────────── Actions ─────────────────────────

async fn choisir_fichier(app: &Rc<App>) {
    let Some(chemin) = dialogs::choisir_fichier(&loc::t("Skin_Fichier"), "PNG", &["png"]).await else { return };
    let octets = match std::fs::read(&chemin) {
        Ok(o) => o,
        Err(e) => return dialogs::erreur(app, &loc::t("Skin_Erreur"), &e.to_string()).await,
    };
    if !skins::skin_valide(&octets) {
        return dialogs::erreur(app, &loc::t("Skin_Erreur"), &loc::t("Skin_Invalide")).await;
    }
    // bras fins ou larges : choisis d'après la texture (on peut toujours changer ensuite)
    let fin = skins::est_fin(&octets);
    skins::ajouter_historique(&octets, fin);
    afficher_historique(app);
    app.skin.borrow_mut().fichier = Some(octets);
    let st = s(app);
    st.set_slim(fin);
    st.set_has_file(true);
    st.set_file_name(chemin.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default().into());
    st.set_info("".into());
    afficher_personnage(app);
}

/// « Mes skins » : la tête de chaque skin de l'historique, le skin porté marqué.
fn afficher_historique(app: &Rc<App>) {
    let actuel = {
        let e = app.skin.borrow();
        if e.skin_actuel.is_empty() { String::new() } else { skins::id_historique(&e.skin_actuel) }
    };
    let items: Vec<SkinHistoryItem> = skins::historique()
        .into_iter()
        .filter_map(|(chemin, _)| {
            let png = std::fs::read(&chemin).ok()?;
            let tete = skins::rendre_tete(&png)?;
            let id = chemin.file_stem()?.to_string_lossy().to_string();
            Some(SkinHistoryItem {
                current: id.trim_end_matches("-fin") == actuel,
                id: id.into(),
                head: Image::from_rgba8(images::tampon(&tete)),
            })
        })
        .collect();
    s(app).set_history(modele(items));
}

/// Un skin de l'historique choisi : il devient le skin à envoyer (comme un fichier choisi).
fn reprendre_historique(app: &Rc<App>, id: &str) {
    let Some((chemin, fin)) = skins::historique().into_iter().find(|(p, _)| p.file_stem().is_some_and(|n| n.to_string_lossy() == id)) else {
        return;
    };
    let Ok(octets) = std::fs::read(&chemin) else { return };
    let st = s(app);
    // le skin déjà porté : on annule simplement le fichier en attente
    if skins::id_historique(&octets) == skins::id_historique(&app.skin.borrow().skin_actuel) {
        app.skin.borrow_mut().fichier = None;
        st.set_has_file(false);
        st.set_file_name("".into());
    } else {
        app.skin.borrow_mut().fichier = Some(octets);
        st.set_has_file(true);
        st.set_file_name(loc::t("Skin_Precedent").into());
    }
    st.set_slim(fin);
    st.set_info("".into());
    afficher_personnage(app);
}

async fn appliquer(app: &Rc<App>) {
    let Some(png) = app.skin.borrow().fichier.clone() else { return };
    let st = s(app);
    let fin = st.get_slim();
    st.set_busy(true);
    st.set_info("".into());
    let envoi = png.clone();
    // compte Microsoft : chez Mojang ; compte serveur : sur son compte ; solo : le skin du pseudo
    // hors ligne, gardé par le serveur (le jeu le voit en solo)
    let microsoft = account::session().is_some();
    let serveur = compte_serveur::session().is_some();
    let pseudo = super::home::pseudo_actuel(app);
    let resultat = app
        .bg(async move {
            if microsoft {
                skins::changer_skin(envoi, fin).await
            } else if serveur {
                compte_serveur::envoyer_skin(envoi, fin).await
            } else {
                compte_serveur::envoyer_skin_solo(&pseudo, envoi, fin).await
            }
        })
        .await;
    match resultat {
        Ok(()) => {
            {
                let mut e = app.skin.borrow_mut();
                e.skin_actuel = png.clone();
                e.fichier = None;
                if let Some(p) = e.profil.as_mut() {
                    p.fin = fin;
                }
            }
            st.set_has_file(false);
            st.set_file_name("".into());
            if let Some(s) = account::session() {
                skins::memoriser_skin_envoye(&s.uuid, &png, fin);
            }
            skins::ajouter_historique(&png, fin);
            afficher_historique(app);
            st.set_info(loc::t("Skin_Applique").into());
            afficher_personnage(app);
            // La pastille de l'accueil montre la nouvelle tête tout de suite
            if let Some(tete) = skins::rendre_tete(&png) {
                let home = app.ui.global::<HomeState>();
                home.set_has_avatar(true);
                home.set_avatar(Image::from_rgba8(images::tampon(&tete)));
            }
        }
        Err(e) => {
            let message = if e.downcast_ref::<skins::Limite>().is_some() { loc::t("Skin_LimiteEchec") } else { e.to_string() };
            dialogs::erreur(app, &loc::t("Skin_Erreur"), &message).await
        }
    }
    st.set_busy(false);
}

/// La liste d'un type de cosmétique du serveur dans le profil chargé.
fn liste_de<'a>(p: &'a mut Profil, type_: &str) -> &'a mut Vec<skins::Cape> {
    match type_ {
        "chapeau" => &mut p.chapeaux,
        "masque" => &mut p.masques,
        _ => &mut p.ailes,
    }
}

/// Porte un chapeau, un masque ou des ailes du serveur (`id` vide : plus rien de ce type). Le
/// personnage change tout de suite ; sans compte serveur ou verrouillé, on explique.
async fn changer_cosmetique(app: &Rc<App>, type_: &'static str, id: String) {
    let (verrouille, sur_mesure, avant) = {
        let mut e = app.skin.borrow_mut();
        let Some(p) = e.profil.as_mut() else { return };
        let liste = liste_de(p, type_);
        let avant = liste.iter().find(|c| c.active).map(|c| c.id.clone()).unwrap_or_default();
        (liste.iter().any(|c| c.id == id && c.verrouillee), liste.iter().any(|c| c.id == id && c.sur_mesure), avant)
    };
    // un clic sur le cosmétique déjà porté l'enlève (pas de confirmation, pas de second clic)
    let id = if avant == id && !id.is_empty() { String::new() } else { id };
    if avant == id {
        return;
    }
    if verrouille {
        let site = loc::t("Cos_Verrouillee_Site");
        if dialogs::confirmer(app, &loc::t("Cos_Verrouillee_Titre"), &loc::t("Cos_Verrouillee_Texte"), Some(&site), None, false).await {
            super::home::ouvrir_site(app).await;
        }
        return;
    }
    if compte_serveur::session().is_none() {
        dialogs::info(app, &loc::t("Skin_ErreurCape"), &loc::t("Cos_Serveur_SansCompte")).await;
        return;
    }
    // le drapeau de faction se porte ici, mais se dessine sur le site : on le dit, avec un lien
    if sur_mesure {
        let a = app.clone();
        lancer(async move {
            let site = loc::t("Cos_Verrouillee_Site");
            if dialogs::confirmer(&a, &loc::t("Cos_Drapeau_Titre"), &loc::t("Cos_Drapeau_Texte"), Some(&site), None, false).await {
                super::home::ouvrir_site(&a).await;
            }
        });
    }
    let choisir = |app: &Rc<App>, id: &str| {
        if let Some(p) = app.skin.borrow_mut().profil.as_mut() {
            for c in liste_de(p, type_).iter_mut() {
                c.active = c.id == id;
            }
        }
        afficher_capes(app);
        afficher_personnage(app);
    };
    choisir(app, &id);
    let envoi = id.clone();
    let resultat = app.bg(async move { compte_serveur::porter(if envoi.is_empty() { None } else { Some(envoi.as_str()) }, type_).await }).await;
    match resultat {
        Ok(()) => s(app).set_info(loc::t("Cos_Porte").into()),
        Err(e) => {
            choisir(app, &avant); // on revient à ce qui est vraiment porté
            dialogs::erreur(app, &loc::t("Skin_ErreurCape"), &e.to_string()).await;
        }
    }
}

/// Applique une cape dans l'interface (sans attendre le serveur).
fn cape_localement(app: &Rc<App>, id: &str) {
    if let Some(p) = app.skin.borrow_mut().profil.as_mut() {
        for c in p.capes.iter_mut() {
            c.active = c.id == id;
        }
    }
    afficher_capes(app);
    afficher_personnage(app);
}

/// La cape change tout de suite à l'écran ; la demande part ensuite à Mojang.
/// Si l'utilisateur change encore d'avis pendant l'envoi, seule la dernière demande compte.
async fn changer_cape(app: &Rc<App>, id: String) {
    let st = s(app);
    // cape du serveur à débloquer : on dit comment l'obtenir, sans la porter
    let (verrouillee, sur_mesure) = app.skin.borrow().profil.as_ref().and_then(|p| p.capes.iter().find(|c| c.id == id)).map_or((false, false), |c| (c.verrouillee, c.sur_mesure));
    if verrouillee {
        let a = app.clone();
        lancer(async move {
            let site = loc::t("Cos_Verrouillee_Site");
            let texte = loc::t(if sur_mesure { "Cos_SurMesure_Verrouillee" } else { "Cos_Verrouillee_Texte" });
            if dialogs::confirmer(&a, &loc::t("Cos_Verrouillee_Titre"), &texte, Some(&site), None, false).await {
                super::home::ouvrir_site(&a).await;
            }
        });
        return;
    }
    // la cape sur mesure se porte ici, mais se dessine sur le site : on le dit, avec un lien
    if sur_mesure {
        let a = app.clone();
        lancer(async move {
            let site = loc::t("Cos_Verrouillee_Site");
            if dialogs::confirmer(&a, &loc::t("Cos_SurMesure_Titre"), &loc::t("Cos_SurMesure_Texte"), Some(&site), None, false).await {
                super::home::ouvrir_site(&a).await;
            }
        });
    }
    // sans compte serveur (solo) : la cape se choisit une fois connecté
    if account::session().is_none() && compte_serveur::session().is_none() {
        dialogs::info(app, &loc::t("Skin_ErreurCape"), &loc::t("Cos_Serveur_SansCompte")).await;
        return;
    }
    {
        let mut e = app.skin.borrow_mut();
        if e.cape_voulue == id {
            return;
        }
        e.cape_voulue = id.clone();
    }
    st.set_info("".into());
    cape_localement(app, &id);

    if std::mem::replace(&mut app.skin.borrow_mut().envoi_cape, true) {
        return; // un envoi est déjà en cours : il enverra aussi cette dernière demande
    }
    let mut essai = 0usize;
    loop {
        // Courte pause : si l'utilisateur clique encore sur d'autres capes, une seule demande partira
        app.bg(async { tokio::time::sleep(std::time::Duration::from_millis(500)).await }).await;
        let voulue = app.skin.borrow().cape_voulue.clone();
        if voulue == app.skin.borrow().cape_confirmee {
            app.skin.borrow_mut().envoi_cape = false;
            return; // revenu à la cape déjà portée : rien à envoyer
        }
        let envoi = voulue.clone();
        // compte Microsoft : chez Mojang ; sinon : sur le serveur (compte serveur)
        let microsoft = account::session().is_some();
        let resultat = app
            .bg(async move {
                let id = if envoi.is_empty() { None } else { Some(envoi.as_str()) };
                if microsoft { skins::activer_cape(id).await } else { compte_serveur::porter_cape(id).await }
            })
            .await;
        match resultat {
            Ok(()) => {
                let mut e = app.skin.borrow_mut();
                e.cape_confirmee = voulue.clone();
                if let (Some(p), Some(s)) = (e.profil.as_ref(), account::session()) {
                    skins::enregistrer_profil(&s.uuid, p); // dernier état connu
                }
                if e.cape_voulue == voulue {
                    e.envoi_cape = false;
                    e.limite_signalee = false;
                    drop(e);
                    st.set_info(loc::t("Skin_CapeChangee").into());
                    return;
                }
                // une autre cape a été demandée entre-temps : on l'envoie
            }
            Err(e) => {
                // Mojang limite les demandes : la cape reste affichée, on réessaie en patientant
                if let Some(limite) = e.downcast_ref::<skins::Limite>() {
                    essai += 1;
                    if essai <= 4 {
                        app.skin.borrow_mut().limite_cape = true;
                        signaler_limite(app);
                        let attente = (if limite.attente > 0 { limite.attente } else { 5u64 << (essai - 1).min(3) }).clamp(2, 120);
                        app.bg(async move { tokio::time::sleep(std::time::Duration::from_secs(attente)).await }).await;
                        continue;
                    }
                }
                let (confirmee, message) = {
                    let mut etat = app.skin.borrow_mut();
                    etat.envoi_cape = false;
                    etat.cape_voulue = etat.cape_confirmee.clone();
                    let message = if e.downcast_ref::<skins::Limite>().is_some() { loc::t("Skin_LimiteEchec") } else { e.to_string() };
                    (etat.cape_confirmee.clone(), message)
                };
                cape_localement(app, &confirmee); // on revient à la cape réellement portée
                dialogs::erreur(app, &loc::t("Skin_ErreurCape"), &message).await;
                return;
            }
        }
    }
}
