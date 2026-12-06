//! Constantes globales de l'application.

/// Version du launcher. Doit correspondre au tag de la release GitHub (sans le "v")
/// et au nom du dossier d'installation "Misty-{VERSION}".
pub const VERSION: &str = "0.3.8";
/// Version du format de data.txt. À incrémenter quand on ajoute/retire une clé.
pub const DATA_VERSION: &str = "1.3.9";
pub const GITHUB_REPO: &str = "evandominique99-ux/Projet-Launcher";
pub const DISCORD_APP_ID: &str = "1536551827640680528";
/// L'invitation au serveur Discord de SparnaCraft (bouton de la barre du haut et de l'écran d'entrée)
pub const DISCORD_INVITATION: &str = "https://discord.gg/WKBTk4XkdG";
pub const RAM_PAR_DEFAUT_MO: u32 = 4096;
/// Nom du fichier de l'application (Cargo.toml : [[bin]] name). Les dossiers de données gardent
/// le nom « Misty » (les renommer perdrait les profils et les mondes déjà installés).
pub const EXE: &str = "SparnaCraft.exe";

/// Serveur d'authentification des comptes serveur (pseudo + mot de passe, sans Microsoft) :
/// l'adresse racine de l'API Yggdrasil (voir serveur-auth/ à la racine du projet), sans « / » final.
/// Vide : la carte « Compte serveur » des options l'indique et la connexion est refusée.
/// Par défaut : le serveur d'exemple lancé sur ce PC (tests). En production : l'adresse HTTPS publique.
pub const AUTH_SERVEUR: &str = "http://localhost:8080";
/// authlib-injector : redirige l'authentification du jeu vers AUTH_SERVEUR (version fixée).
/// 1.2.8 au minimum : avant, Minecraft 26.3 (authlib 10, adresses « discovery ») ignorait le
/// serveur et gardait le skin par défaut.
pub const AUTHLIB_INJECTOR_VERSION: &str = "1.2.8";
pub const AUTHLIB_INJECTOR_URL: &str = "https://github.com/yushijinhun/authlib-injector/releases/download/v1.2.8/authlib-injector-1.2.8.jar";
/// SHA-1 attendu du jar ci-dessus.
pub const AUTHLIB_INJECTOR_SHA1: Option<&str> = Some("0e0e66d8a4f91a26f33b9c09f5cdffce4a11f0b8");

/// User-Agent demandé par Modrinth : "auteur/projet/version (contact)".
pub fn user_agent() -> String {
    format!("{GITHUB_REPO}/{VERSION} (github.com/{GITHUB_REPO})")
}
