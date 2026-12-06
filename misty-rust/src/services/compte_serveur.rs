//! Comptes serveur : pseudo + mot de passe, sans compte Microsoft (comme NationsGlory).
//!
//! Le joueur crée un compte sur le serveur d'authentification du projet (`app_info::AUTH_SERVEUR`,
//! une API Yggdrasil : voir serveur-auth/ à la racine du projet). Le launcher garde le jeton de
//! session, jamais le mot de passe, et lance le jeu avec authlib-injector : l'entrée sur un serveur
//! passe alors par ce serveur d'authentification au lieu de Mojang. Le serveur Minecraft, lancé lui
//! aussi avec authlib-injector et `online-mode=true`, vérifie donc chaque joueur : personne ne peut
//! prendre le pseudo d'un autre.
//!
//! Fichier : DataDir\serveur.json (comptes, compte actif, et si c'est lui qui joue).

use super::{app_info, download, http, journal, loc, paths};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::path::PathBuf;

/// Session de jeu d'un compte serveur.
#[derive(Clone, Debug)]
pub struct Session {
    pub pseudo: String,
    pub uuid: String,
    pub jeton: String,
}

/// Compte affiché dans les listes.
#[derive(Clone, Debug)]
pub struct CompteInfo {
    pub pseudo: String,
    pub uuid: String,
    pub actif: bool,
}

#[derive(Serialize, Deserialize, Default, Clone)]
struct Compte {
    pseudo: String,
    uuid: String,
    jeton: String,
}

#[derive(Serialize, Deserialize, Default)]
struct Fichier {
    /// Identifiant de ce launcher auprès du serveur d'authentification (créé une fois).
    #[serde(default)]
    client_token: String,
    #[serde(default)]
    actif: String,
    /// Le compte actif est celui qui joue (sinon : compte Microsoft ou pseudo hors ligne).
    #[serde(default)]
    utilise: bool,
    #[serde(default)]
    comptes: Vec<Compte>,
}

fn chemin() -> PathBuf {
    paths::data_dir().join("serveur.json")
}

fn lire() -> Fichier {
    std::fs::read_to_string(chemin()).ok().and_then(|t| serde_json::from_str(&t).ok()).unwrap_or_default()
}

fn ecrire(f: &Fichier) {
    let _ = std::fs::create_dir_all(paths::data_dir());
    let _ = std::fs::write(chemin(), serde_json::to_string_pretty(f).unwrap_or_default());
}

fn compte_actif(f: &Fichier) -> Option<Compte> {
    f.comptes.iter().find(|c| c.uuid == f.actif).cloned()
}

/// Un serveur d'authentification est configuré dans ce launcher.
pub fn configure() -> bool {
    !app_info::AUTH_SERVEUR.trim().is_empty()
}

fn url(chemin: &str) -> String {
    format!("{}{chemin}", app_info::AUTH_SERVEUR.trim().trim_end_matches('/'))
}

/// Adresse complète d'une route du serveur d'authentification (API sociale…).
pub fn adresse(chemin: &str) -> String {
    url(chemin)
}

/// Le message d'erreur renvoyé par le serveur (`errorMessage`), sinon un texte général.
pub async fn message_erreur(r: reqwest::Response) -> String {
    let erreur: serde_json::Value = r.json().await.unwrap_or_default();
    erreur["errorMessage"]
        .as_str()
        .or_else(|| erreur["error"].as_str())
        .filter(|m| !m.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| loc::t("Serveur_Refuse"))
}

/// Tous les comptes serveur connus.
pub fn comptes() -> Vec<CompteInfo> {
    let f = lire();
    f.comptes.iter().map(|c| CompteInfo { pseudo: c.pseudo.clone(), uuid: c.uuid.clone(), actif: f.utilise && c.uuid == f.actif }).collect()
}

/// Un compte serveur est choisi pour jouer.
pub fn utilise() -> bool {
    session().is_some()
}

/// Le compte serveur qui joue, s'il y en a un.
pub fn session() -> Option<Session> {
    let f = lire();
    if !f.utilise {
        return None;
    }
    compte_actif(&f).map(|c| Session { pseudo: c.pseudo, uuid: c.uuid, jeton: c.jeton })
}

/// Le dernier compte serveur utilisé (même en mode solo) : « Continuer en tant que … ».
pub fn compte_memorise() -> Option<CompteInfo> {
    let f = lire();
    compte_actif(&f).map(|c| CompteInfo { pseudo: c.pseudo, uuid: c.uuid, actif: f.utilise })
}

/// Joue avec ce compte serveur.
pub fn utiliser(uuid: &str) {
    let mut f = lire();
    if f.comptes.iter().any(|c| c.uuid == uuid) {
        f.actif = uuid.to_string();
        f.utilise = true;
        ecrire(&f);
    }
}

/// Le joueur passe sur un compte Microsoft ou un pseudo hors ligne (les comptes restent).
pub fn ne_plus_utiliser() {
    let mut f = lire();
    if f.utilise {
        f.utilise = false;
        ecrire(&f);
    }
}

/// Oublie un compte (le jeton est aussi révoqué sur le serveur, sans attendre la réponse).
pub fn oublier(uuid: &str) -> Option<(String, String)> {
    let mut f = lire();
    let compte = f.comptes.iter().find(|c| c.uuid == uuid).cloned();
    f.comptes.retain(|c| c.uuid != uuid);
    if f.actif == uuid {
        f.actif.clear();
        f.utilise = false;
    }
    let client_token = f.client_token.clone();
    ecrire(&f);
    compte.map(|c| (c.jeton, client_token))
}

/// Révoque un jeton sur le serveur (best effort).
pub async fn revoquer(jeton: String, client_token: String) {
    if !configure() {
        return;
    }
    let _ = http::client().post(url("/yggdrasil/authserver/invalidate")).json(&json!({ "accessToken": jeton, "clientToken": client_token })).send().await;
}

fn enregistrer(compte: Compte) {
    let mut f = lire();
    f.actif = compte.uuid.clone();
    f.utilise = true;
    match f.comptes.iter_mut().find(|c| c.uuid == compte.uuid) {
        Some(existant) => *existant = compte,
        None => f.comptes.push(compte),
    }
    ecrire(&f);
}

fn client_token() -> String {
    let mut f = lire();
    if f.client_token.is_empty() {
        f.client_token = uuid::Uuid::new_v4().simple().to_string();
        ecrire(&f);
    }
    f.client_token
}

#[derive(Deserialize)]
struct Profil {
    id: String,
    name: String,
}

#[derive(Deserialize)]
struct ReponseAuth {
    #[serde(rename = "accessToken")]
    access_token: String,
    #[serde(rename = "selectedProfile")]
    selected_profile: Option<Profil>,
}

/// Le serveur ne répond pas (arrêté, hors ligne) : un message clair plutôt que l'erreur réseau brute.
fn injoignable(e: reqwest::Error) -> anyhow::Error {
    if e.is_connect() || e.is_timeout() {
        anyhow::anyhow!(loc::t("Serveur_Injoignable"))
    } else {
        e.into()
    }
}

/// POST JSON vers le serveur d'authentification. Une erreur porte le message du serveur.
async fn poster(chemin: &str, corps: serde_json::Value) -> anyhow::Result<reqwest::Response> {
    if !configure() {
        anyhow::bail!(loc::t("Serveur_NonConfigure"));
    }
    let r = http::client().post(url(chemin)).json(&corps).send().await.map_err(injoignable)?;
    if r.status().is_success() {
        return Ok(r);
    }
    anyhow::bail!(message_erreur(r).await)
}

/// Pseudo Minecraft valide : 3 à 16 caractères, lettres, chiffres et _.
pub fn pseudo_valide(pseudo: &str) -> bool {
    (3..=16).contains(&pseudo.len()) && pseudo.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
}

/// Connexion avec pseudo + mot de passe. Le compte devient celui qui joue.
pub async fn connexion(pseudo: &str, mot_de_passe: &str) -> anyhow::Result<Session> {
    let corps = json!({
        "agent": { "name": "Minecraft", "version": 1 },
        "username": pseudo,
        "password": mot_de_passe,
        "clientToken": client_token(),
        "requestUser": false
    });
    let reponse: ReponseAuth = poster("/yggdrasil/authserver/authenticate", corps).await?.json().await?;
    let profil = reponse.selected_profile.ok_or_else(|| anyhow::anyhow!(loc::t("Serveur_PasDeProfil")))?;
    let session = Session { pseudo: profil.name, uuid: profil.id, jeton: reponse.access_token };
    enregistrer(Compte { pseudo: session.pseudo.clone(), uuid: session.uuid.clone(), jeton: session.jeton.clone() });
    Ok(session)
}

/// Création du compte sur le serveur, puis connexion. `parrain` : le pseudo du joueur qui l'a
/// invité (vide : personne), pour le parrainage.
pub async fn inscription(pseudo: &str, mot_de_passe: &str, parrain: &str) -> anyhow::Result<Session> {
    if !pseudo_valide(pseudo) {
        anyhow::bail!(loc::t("Serveur_PseudoInvalide"));
    }
    if mot_de_passe.chars().count() < 6 {
        anyhow::bail!(loc::t("Serveur_MotDePasseCourt"));
    }
    let parrain = parrain.trim();
    let corps = if parrain.is_empty() { json!({ "username": pseudo, "password": mot_de_passe }) } else { json!({ "username": pseudo, "password": mot_de_passe, "parrain": parrain }) };
    poster("/api/register", corps).await?;
    connexion(pseudo, mot_de_passe).await
}

/// Les connexions Google, Discord, Microsoft que le serveur propose (ses identifiants : "google"…).
/// Serveur injoignable : aucune.
pub async fn fournisseurs() -> Vec<String> {
    #[derive(Deserialize)]
    struct Fournisseur {
        id: String,
    }
    #[derive(Deserialize)]
    struct Reponse {
        fournisseurs: Vec<Fournisseur>,
    }
    if !configure() {
        return Vec::new();
    }
    let r = http::client().get(url("/api/oauth")).timeout(std::time::Duration::from_secs(5)).send().await;
    match r {
        Ok(r) if r.status().is_success() => r.json::<Reponse>().await.map(|r| r.fournisseurs.into_iter().map(|f| f.id).collect()).unwrap_or_default(),
        _ => Vec::new(),
    }
}

/// Numéro de la connexion Google & co en cours : en lancer une autre (ou l'annuler) arrête l'attente.
static TENTATIVE: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);

/// Arrête l'attente d'une connexion Google & co.
pub fn annuler_connexion_externe() {
    TENTATIVE.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
}

/// Connexion avec Google, Discord ou Microsoft : le navigateur s'ouvre sur le serveur, le joueur se
/// connecte chez le fournisseur (son compte serveur est créé s'il n'en a pas), et le launcher
/// récupère sa session avec un code secret à lui (nonce), demandé toutes les 2 secondes. 10 minutes
/// au plus. `None` : attente annulée.
pub async fn connexion_externe(fournisseur: &str) -> anyhow::Result<Option<Session>> {
    use std::sync::atomic::Ordering;
    if !configure() {
        anyhow::bail!(loc::t("Serveur_NonConfigure"));
    }
    let numero = TENTATIVE.fetch_add(1, Ordering::SeqCst) + 1;
    let nonce = format!("{}{}", uuid::Uuid::new_v4().simple(), uuid::Uuid::new_v4().simple());
    super::system_info::ouvrir(&url(&format!("/oauth/{fournisseur}/debut?launcher={nonce}")));
    let ct = client_token();
    let fin = std::time::Instant::now() + std::time::Duration::from_secs(600);
    while std::time::Instant::now() < fin {
        tokio::time::sleep(std::time::Duration::from_secs(2)).await;
        if TENTATIVE.load(Ordering::SeqCst) != numero {
            return Ok(None);
        }
        let r = match http::client().post(url("/api/oauth/launcher")).json(&json!({ "nonce": nonce, "clientToken": ct })).timeout(std::time::Duration::from_secs(8)).send().await {
            Ok(r) => r,
            Err(_) => continue, // réseau qui hoquette : on réessaie
        };
        if !r.status().is_success() {
            anyhow::bail!(message_erreur(r).await);
        }
        let v: serde_json::Value = r.json().await?;
        if v["attente"].as_bool() == Some(true) {
            continue;
        }
        let reponse: ReponseAuth = serde_json::from_value(v)?;
        let profil = reponse.selected_profile.ok_or_else(|| anyhow::anyhow!(loc::t("Serveur_PasDeProfil")))?;
        let session = Session { pseudo: profil.name, uuid: profil.id, jeton: reponse.access_token };
        enregistrer(Compte { pseudo: session.pseudo.clone(), uuid: session.uuid.clone(), jeton: session.jeton.clone() });
        return Ok(Some(session));
    }
    anyhow::bail!(loc::t("Choix_Externe_Expire"))
}

/// Avant de lancer le jeu : le jeton est vérifié, et renouvelé s'il ne vaut plus. Serveur
/// injoignable : la session gardée est utilisée (le solo marche ; un serveur la refusera).
pub async fn session_pour_jouer() -> anyhow::Result<Session> {
    let f = lire();
    let Some(compte) = compte_actif(&f).filter(|_| f.utilise) else { anyhow::bail!(loc::t("Serveur_NonConnecte")) };
    let ct = client_token();
    let valide = http::client().post(url("/yggdrasil/authserver/validate")).json(&json!({ "accessToken": compte.jeton, "clientToken": ct })).send().await;
    match valide {
        Ok(r) if r.status().is_success() => return Ok(Session { pseudo: compte.pseudo, uuid: compte.uuid, jeton: compte.jeton }),
        Ok(_) => {}
        Err(e) => {
            journal::info(&format!("Serveur d'authentification injoignable ({e}) : la session gardée est utilisée"));
            return Ok(Session { pseudo: compte.pseudo, uuid: compte.uuid, jeton: compte.jeton });
        }
    }
    let corps = json!({ "accessToken": compte.jeton, "clientToken": ct, "requestUser": false });
    let reponse: ReponseAuth = match poster("/yggdrasil/authserver/refresh", corps).await {
        Ok(r) => r.json().await?,
        Err(_) => anyhow::bail!(loc::t("Serveur_SessionExpiree")),
    };
    let pseudo = reponse.selected_profile.map(|p| p.name).unwrap_or(compte.pseudo);
    let session = Session { pseudo, uuid: compte.uuid, jeton: reponse.access_token };
    enregistrer(Compte { pseudo: session.pseudo.clone(), uuid: session.uuid.clone(), jeton: session.jeton.clone() });
    journal::info("Jeton du compte serveur renouvelé avant le lancement");
    Ok(session)
}

/// authlib-injector (téléchargé la première fois), et les arguments Java qui le branchent sur le
/// serveur d'authentification : l'agent, et les métadonnées du serveur déjà lues (le jeu démarre
/// même si le serveur ne répond pas, en solo par exemple ; les dernières connues sont gardées).
/// Utilisé sur le serveur (compte serveur) comme en solo (le skin vient du serveur).
pub async fn arguments_injecteur() -> anyhow::Result<Vec<String>> {
    let dossier = paths::data_dir().join("authlib-injector");
    // un fichier par version : une mise à jour du launcher remplace l'ancien jar
    let jar = dossier.join(format!("authlib-injector-{}.jar", app_info::AUTHLIB_INJECTOR_VERSION));
    if !jar.exists() {
        download::fichier(app_info::AUTHLIB_INJECTOR_URL, &jar, app_info::AUTHLIB_INJECTOR_SHA1).await?;
        let _ = std::fs::remove_file(dossier.join("authlib-injector.jar"));
    }
    let api = url(API_YGGDRASIL);
    let mut arguments = vec![format!("-javaagent:{}={api}", jar.to_string_lossy())];
    let cache = dossier.join("metadonnees.json");
    let lues = async {
        let r = http::client().get(format!("{api}/")).timeout(std::time::Duration::from_secs(4)).send().await.ok()?;
        r.error_for_status().ok()?.text().await.ok()
    }
    .await;
    match lues {
        Some(texte) => {
            let _ = std::fs::write(&cache, &texte);
            arguments.push(format!("-Dauthlibinjector.yggdrasil.prefetched={}", base64(texte.as_bytes())));
        }
        None => {
            if let Ok(texte) = std::fs::read_to_string(&cache) {
                arguments.push(format!("-Dauthlibinjector.yggdrasil.prefetched={}", base64(texte.as_bytes())));
            }
        }
    }
    Ok(arguments)
}

/// Adresse des services façon Mojang du serveur, pour Horizon (`HORIZON_API_DISCOVERY`).
pub fn adresse_discovery() -> String {
    url("/discovery/minecraft/client")
}

/// Service de cosmétiques du serveur pour Horizon (`HORIZON_COSMETICS_API`) : il y lit les chapeaux,
/// masques et objets de dos des joueurs, et les dessine en 3D.
pub fn adresse_cosmetiques() -> String {
    url("").trim_end_matches('/').to_string()
}

/// Préfixe de l'API Yggdrasil sur le serveur d'authentification (la racine est le site).
const API_YGGDRASIL: &str = "/yggdrasil";

/// Encodage base64 standard (sans dépendance de plus).
fn base64(octets: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut sortie = String::with_capacity(octets.len().div_ceil(3) * 4);
    for bloc in octets.chunks(3) {
        let n = (bloc[0] as u32) << 16 | (*bloc.get(1).unwrap_or(&0) as u32) << 8 | *bloc.get(2).unwrap_or(&0) as u32;
        for i in 0..4 {
            if i <= bloc.len() {
                sortie.push(TABLE[(n >> (18 - 6 * i) & 63) as usize] as char);
            } else {
                sortie.push('=');
            }
        }
    }
    sortie
}

// ───────────────────────── Site ─────────────────────────

/// Adresse du site du serveur, déjà connecté au compte serveur qui joue : un code à usage unique
/// (2 minutes) que le site échange contre sa session. Sans compte, ou si le serveur ne répond
/// pas : la page d'accueil du site.
pub async fn adresse_site() -> String {
    let accueil = url("/");
    let Some(session) = session() else { return accueil };
    #[derive(Deserialize)]
    struct Reponse {
        code: String,
    }
    let demander = |jeton: String| async move {
        http::client().post(url("/api/lien-site")).bearer_auth(jeton).timeout(std::time::Duration::from_secs(6)).send().await.ok()
    };
    let mut r = demander(session.jeton).await;
    if r.as_ref().is_some_and(|r| r.status() == reqwest::StatusCode::UNAUTHORIZED) {
        if let Ok(s) = session_pour_jouer().await {
            r = demander(s.jeton).await;
        }
    }
    let code = match r {
        Some(r) if r.status().is_success() => r.json::<Reponse>().await.ok().map(|r| r.code),
        _ => None,
    };
    match code {
        Some(code) => format!("{accueil}#code={code}"),
        None => accueil,
    }
}

// ───────────────────────── Skins ─────────────────────────

/// Skin d'un joueur du serveur (PNG et modèle fin), par son UUID. En solo, l'UUID du pseudo
/// (`account::uuid_hors_ligne`) est celui du compte serveur du même nom : le skin est le même.
pub async fn skin_de(uuid: &str) -> Option<(Vec<u8>, bool)> {
    if !configure() {
        return None;
    }
    #[derive(Deserialize)]
    struct Skin {
        url: String,
        #[serde(default)]
        fin: bool,
    }
    #[derive(Deserialize)]
    struct Reponse {
        skin: Option<Skin>,
    }
    let r = http::client().get(url(&format!("/api/skin/{uuid}"))).timeout(std::time::Duration::from_secs(8)).send().await.ok()?;
    let skin = r.error_for_status().ok()?.json::<Reponse>().await.ok()?.skin?;
    let png = super::skins::telecharger(&skin.url).await.ok()?;
    Some((png, skin.fin))
}

/// Skin et capes d'un joueur du serveur, sous la forme du profil Mojang (l'onglet Skin les montre
/// pareil). Le compte serveur qui joue voit toutes les capes du serveur (celles à débloquer
/// verrouillées) ; un autre joueur (solo) : seulement la cape qu'il porte.
pub async fn profil_skin(uuid: &str) -> Option<super::skins::Profil> {
    if !configure() {
        return None;
    }
    #[derive(Deserialize)]
    struct Skin {
        url: String,
        #[serde(default)]
        fin: bool,
    }
    #[derive(Deserialize)]
    struct CapePortee {
        id: String,
        nom: String,
        url: String,
        #[serde(default)]
        elytres: Option<String>,
        #[serde(default)]
        modele: Option<String>,
    }
    #[derive(Deserialize)]
    struct Joueur {
        skin: Option<Skin>,
        cape: Option<CapePortee>,
        #[serde(default)]
        chapeau: Option<CapePortee>,
        #[serde(default)]
        ailes: Option<CapePortee>,
        #[serde(default)]
        masque: Option<CapePortee>,
    }
    let r = http::client().get(url(&format!("/api/skin/{uuid}"))).timeout(std::time::Duration::from_secs(8)).send().await.ok()?;
    let joueur = r.error_for_status().ok()?.json::<Joueur>().await.ok()?;
    let mut profil = super::skins::Profil {
        skin_url: joueur.skin.as_ref().map(|s| s.url.clone()).unwrap_or_default(),
        fin: joueur.skin.as_ref().is_some_and(|s| s.fin),
        ..Default::default()
    };
    let id_de = |c: &Option<CapePortee>| c.as_ref().map(|c| c.id.clone()).unwrap_or_default();
    let portes = [("cape", id_de(&joueur.cape)), ("chapeau", id_de(&joueur.chapeau)), ("masque", id_de(&joueur.masque)), ("ailes", id_de(&joueur.ailes))];
    let mien = session().is_some_and(|s| s.uuid == uuid);
    if mien {
        if let Ok(liste) = cosmetiques().await {
            // tout le catalogue, les cosmétiques de l'équipe seulement pour ceux qui les ont
            for (type_, porte) in &portes {
                let items: Vec<super::skins::Cape> = liste
                    .iter()
                    .filter(|c| c.type_ == *type_ && (c.possede || c.acces != "equipe"))
                    .map(|c| {
                        // le style choisi : sa texture et son modèle, pour l'aperçu
                        let s = c.style_choisi();
                        super::skins::Cape {
                            active: c.id == *porte,
                            verrouillee: !c.possede,
                            id: c.id.clone(),
                            nom: c.nom.clone(),
                            url: s.map(|s| s.url.clone()).unwrap_or_else(|| c.url.clone()),
                            rarete: c.rarete.clone(),
                            visage: c.visage,
                            elytres: c.elytres.clone().unwrap_or_default(),
                            modele: s.and_then(|s| s.modele.clone()).or_else(|| c.modele.clone()).unwrap_or_default(),
                            sur_mesure: c.sur_mesure,
                            styles: c.styles_cape(),
                            style: s.map(|s| s.id.clone()).unwrap_or_default(),
                            genre: c.genre.clone(),
                            hauteur: c.hauteur,
                        }
                    })
                    .collect();
                match *type_ {
                    "cape" => profil.capes = items,
                    "chapeau" => profil.chapeaux = items,
                    "masque" => profil.masques = items,
                    _ => profil.ailes = items,
                }
            }
            return Some(profil);
        }
    }
    // un autre joueur (solo) : seulement ce qu'il porte
    let porte = |c: Option<CapePortee>| c.map(|c| super::skins::Cape { id: c.id, nom: c.nom, url: c.url, active: true, verrouillee: false, rarete: String::new(), visage: false, elytres: c.elytres.unwrap_or_default(), modele: c.modele.unwrap_or_default(), sur_mesure: false, styles: Vec::new(), style: String::new(), genre: String::new(), hauteur: 0 });
    profil.capes.extend(porte(joueur.cape));
    profil.chapeaux.extend(porte(joueur.chapeau));
    profil.ailes.extend(porte(joueur.ailes));
    profil.masques.extend(porte(joueur.masque));
    Some(profil)
}

/// Un cosmétique du catalogue du serveur.
#[derive(Deserialize)]
pub struct Cosmetique {
    pub id: String,
    #[serde(rename = "type")]
    pub type_: String,
    pub nom: String,
    pub acces: String,
    pub url: String,
    #[serde(default)]
    pub possede: bool,
    #[serde(default)]
    pub rarete: String,
    #[serde(default)]
    pub visage: bool,
    /// objets de dos : la texture d'élytres des vraies ailes
    #[serde(default)]
    pub elytres: Option<String>,
    /// le modèle 3D (chapeaux, masques, objets de dos)
    #[serde(default)]
    pub modele: Option<String>,
    /// la cape sur mesure : elle se dessine sur le site
    #[serde(default, rename = "surMesure")]
    pub sur_mesure: bool,
    /// ses styles (comme les styles d'une tenue) et celui que le joueur a choisi
    #[serde(default)]
    pub styles: Vec<StyleServeur>,
    #[serde(default)]
    pub style: Option<String>,
    /// son genre (mangas, series, films…), pour le menu de tri
    #[serde(default)]
    pub genre: String,
    /// masque : la hauteur choisie par le joueur (-2 à 2 px)
    #[serde(default)]
    pub hauteur: i32,
}

/// Un style d'un cosmétique du serveur.
#[derive(Deserialize, Clone)]
pub struct StyleServeur {
    pub id: String,
    pub nom: String,
    /// la couleur de sa pastille (« #rrggbb »)
    #[serde(default)]
    pub teinte: Option<String>,
    /// « inclus », « jetons » (s'achète sur le site) ou « vote » (palier de vote)
    #[serde(default)]
    pub acces: String,
    #[serde(default)]
    pub prix: u32,
    #[serde(default)]
    pub palier: Option<String>,
    #[serde(default)]
    pub possede: bool,
    pub url: String,
    #[serde(default)]
    pub modele: Option<String>,
}

impl Cosmetique {
    /// Le style choisi (ou le premier), s'il en a.
    fn style_choisi(&self) -> Option<&StyleServeur> {
        self.style.as_ref().and_then(|s| self.styles.iter().find(|x| &x.id == s)).or(self.styles.first())
    }
    /// Ses styles, pour le Skin du launcher.
    fn styles_cape(&self) -> Vec<super::skins::StyleCape> {
        self.styles
            .iter()
            .map(|s| super::skins::StyleCape {
                id: s.id.clone(),
                nom: s.nom.clone(),
                teinte: s.teinte.clone().unwrap_or_default(),
                acces: s.acces.clone(),
                prix: s.prix,
                palier: s.palier.clone().unwrap_or_default(),
                possede: s.possede,
                url: s.url.clone(),
                modele: s.modele.clone().unwrap_or_default(),
            })
            .collect()
    }
}

/// Choisit le style d'un cosmétique qu'on possède, avec le compte serveur qui joue.
pub async fn choisir_style(id: &str, style: &str) -> anyhow::Result<()> {
    let session = session().ok_or_else(|| anyhow::anyhow!(loc::t("Cos_Serveur_SansCompte")))?;
    let corps = json!({ "id": id, "style": style });
    let envoyer = |jeton: String| {
        let corps = corps.clone();
        async move { http::client().post(url("/api/cosmetiques/style")).bearer_auth(jeton).json(&corps).send().await.map_err(injoignable) }
    };
    let mut r = envoyer(session.jeton).await?;
    if r.status() == reqwest::StatusCode::UNAUTHORIZED {
        r = envoyer(session_pour_jouer().await?.jeton).await?;
    }
    if !r.status().is_success() {
        anyhow::bail!(message_erreur(r).await);
    }
    Ok(())
}

/// Le catalogue, et ce que le compte serveur qui joue possède (jeton renouvelé si besoin).
pub async fn cosmetiques() -> anyhow::Result<Vec<Cosmetique>> {
    #[derive(Deserialize)]
    struct Reponse {
        cosmetiques: Vec<Cosmetique>,
        /// le jeton envoyé a été accepté
        #[serde(default)]
        connecte: bool,
        /// les cosmétiques en 3D passent par-dessus l'armure (Horizon)
        #[serde(default, rename = "surArmure")]
        sur_armure: bool,
    }
    let demander = |jeton: Option<String>| async move {
        let mut r = http::client().get(url("/api/cosmetiques")).timeout(std::time::Duration::from_secs(8));
        if let Some(j) = jeton {
            r = r.bearer_auth(j);
        }
        anyhow::Ok(r.send().await?.error_for_status()?.json::<Reponse>().await?)
    };
    let jeton = session().map(|s| s.jeton);
    let avec_compte = jeton.is_some();
    let mut reponse = demander(jeton).await?;
    // jeton expiré : le serveur répond comme sans compte ; on le renouvelle une fois
    if avec_compte && !reponse.connecte {
        if let Ok(s) = session_pour_jouer().await {
            reponse = demander(Some(s.jeton)).await?;
        }
    }
    SUR_ARMURE.store(reponse.connecte && reponse.sur_armure, std::sync::atomic::Ordering::Relaxed);
    Ok(reponse.cosmetiques)
}

/// Dernier état connu de « cosmétiques par-dessus l'armure » (lu avec le catalogue).
static SUR_ARMURE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
pub fn sur_armure() -> bool {
    SUR_ARMURE.load(std::sync::atomic::Ordering::Relaxed)
}

/// Les cosmétiques en 3D par-dessus l'armure (ou non), avec le compte serveur qui joue.
pub async fn changer_sur_armure(actif: bool) -> anyhow::Result<()> {
    let session = session().ok_or_else(|| anyhow::anyhow!(loc::t("Cos_Serveur_SansCompte")))?;
    let corps = json!({ "actif": actif });
    let envoyer = |jeton: String| {
        let corps = corps.clone();
        async move { http::client().post(url("/api/cosmetiques/armure")).bearer_auth(jeton).json(&corps).send().await.map_err(injoignable) }
    };
    let mut r = envoyer(session.jeton).await?;
    if r.status() == reqwest::StatusCode::UNAUTHORIZED {
        r = envoyer(session_pour_jouer().await?.jeton).await?;
    }
    if !r.status().is_success() {
        anyhow::bail!(message_erreur(r).await);
    }
    SUR_ARMURE.store(actif, std::sync::atomic::Ordering::Relaxed);
    Ok(())
}

/// Porte une cape du serveur (`None` : l'enlève) avec le compte serveur qui joue.
pub async fn porter_cape(id: Option<&str>) -> anyhow::Result<()> {
    porter(id, "cape").await
}

/// Porte un cosmétique du serveur de ce type (« cape », « chapeau », « ailes » ; `None` : l'enlève).
pub async fn porter(id: Option<&str>, type_: &str) -> anyhow::Result<()> {
    let session = session().ok_or_else(|| anyhow::anyhow!(loc::t("Cos_Serveur_SansCompte")))?;
    let corps = json!({ "id": id, "type": type_ });
    let envoyer = |jeton: String| {
        let corps = corps.clone();
        async move { http::client().post(url("/api/cosmetiques/porter")).bearer_auth(jeton).json(&corps).send().await.map_err(injoignable) }
    };
    let mut r = envoyer(session.jeton).await?;
    if r.status() == reqwest::StatusCode::UNAUTHORIZED {
        r = envoyer(session_pour_jouer().await?.jeton).await?;
    }
    if !r.status().is_success() {
        anyhow::bail!(message_erreur(r).await);
    }
    Ok(())
}

/// Envoie un nouveau skin pour le compte serveur qui joue (jeton renouvelé si besoin).
pub async fn envoyer_skin(png: Vec<u8>, fin: bool) -> anyhow::Result<()> {
    let session = session().ok_or_else(|| anyhow::anyhow!(loc::t("Skin_Serveur_SansCompte")))?;
    let corps = json!({ "png": base64(&png), "fin": fin });
    let envoyer = |jeton: String| {
        let corps = corps.clone();
        async move { http::client().post(url("/api/skin")).bearer_auth(jeton).json(&corps).send().await.map_err(injoignable) }
    };
    let mut r = envoyer(session.jeton).await?;
    if r.status() == reqwest::StatusCode::UNAUTHORIZED {
        r = envoyer(session_pour_jouer().await?.jeton).await?;
    }
    if !r.status().is_success() {
        anyhow::bail!(message_erreur(r).await);
    }
    Ok(())
}

/// Skin du mode solo : gardé par le serveur pour ce pseudo hors ligne (sans compte), lié à ce
/// launcher. Le jeu le voit en solo, et l'onglet Skin le montre. Un pseudo qui est déjà un compte
/// du serveur est refusé (le message du serveur le dit).
pub async fn envoyer_skin_solo(pseudo: &str, png: Vec<u8>, fin: bool) -> anyhow::Result<()> {
    poster("/api/skin-solo", json!({ "pseudo": pseudo, "clientToken": client_token(), "png": base64(&png), "fin": fin })).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    #[test]
    fn base64() {
        assert_eq!(super::base64(b"Misty"), "TWlzdHk=");
        assert_eq!(super::base64(b"Misty!"), "TWlzdHkh");
        assert_eq!(super::base64(b"ab"), "YWI=");
    }

    #[test]
    fn pseudos() {
        assert!(super::pseudo_valide("Steve_42"));
        assert!(!super::pseudo_valide("ab"));
        assert!(!super::pseudo_valide("pseudo avec espace"));
        assert!(!super::pseudo_valide("abcdefghijklmnopq"));
    }
}
