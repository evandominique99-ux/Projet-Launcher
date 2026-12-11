// build.rs — intègre l'icône Windows et la clé CurseForge. Misty Client n'est plus dans l'exe :
// le launcher le télécharge depuis les releases GitHub de Misty-Client (src/services/client.rs).
// (L'interface Slint se compile dans son propre crate : misty-ui/.)

fn main() {
    // Clé API CurseForge (privée, ignorée par git) : le fichier indiqué par MISTY_CF_KEY_FICHIER (hors
    // du projet, par exemple hors d'un coffre synchronisé), sinon misty-rust/curseforge.key
    println!("cargo:rerun-if-env-changed=MISTY_CF_KEY_FICHIER");
    let fichier = std::env::var("MISTY_CF_KEY_FICHIER").ok();
    for chemin in fichier.iter().map(String::as_str).chain(["curseforge.key"]) {
        println!("cargo:rerun-if-changed={chemin}");
        if let Ok(cle) = std::fs::read_to_string(chemin) {
            let cle = cle.trim();
            if !cle.is_empty() {
                println!("cargo:rustc-env=MISTY_CF_KEY={cle}");
                break;
            }
        }
    }

    // Notes de version affichées dans l'application
    println!("cargo:rerun-if-changed=../CHANGELOG.md");

    // Icône de l'exe (Windows)
    // l'icône change (outils/generer-logo.ps1) : l'exe doit être recompilé avec la nouvelle
    println!("cargo:rerun-if-changed=assets/icone.ico");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        let mut res = winresource::WindowsResource::new();
        res.set_icon("assets/icone.ico");
        // le nom vu dans le Gestionnaire des tâches et les propriétés du fichier (l'exe garde son nom)
        res.set("FileDescription", "SparnaCraft");
        res.set("ProductName", "SparnaCraft");
        let _ = res.compile();
    }
}
