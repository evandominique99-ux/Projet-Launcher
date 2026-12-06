//! Mode performance (bouton éclair de la barre du haut) : ce qu'il fait au lancement d'une partie,
//! option par option (cochées dans son menu) :
//! - fermer les applications ouvertes (fenêtres d'autres programmes), sauf Windows, la sécurité,
//!   le Bluetooth, le son, les pilotes et les exceptions du joueur ; fermées poliment (comme la croix :
//!   une application qui a un document non enregistré le demande) ;
//! - graphismes au plus bas dans options.txt (tous les chargeurs : vanilla, Fabric, Forge, NeoForge,
//!   Horizon), distance de rendu à 8 chunks, effets d'écran coupés ; Horizon passe en préréglage « Full Performance »,
//!   mise à l'échelle « Ultra Performance », sans brouillard ni LOD ; les mods de LOD (Distant
//!   Horizons, Voxy) sont coupés et le brouillard de Sodium Extra retiré, s'ils sont installés ;
//! - processeur à fond : plan d'alimentation « Performances élevées » pendant la partie (l'ancien est
//!   remis après), et le jeu en priorité haute. Pas d'overclocking : il passe par le BIOS ou l'outil
//!   du fabricant, et peut abîmer le matériel ;
//! - fermer les bureaux virtuels de Windows (les fenêtres passent sur le bureau restant) ;
//! - plein écran ; V-Sync désactivée ;
//! - fermer le launcher : il se cache pendant la partie et se ferme quand le jeu se ferme.

use std::path::Path;

use super::settings;

/// Les options du menu, gardées dans data.txt.
#[derive(Clone, Debug, PartialEq)]
pub struct Options {
    pub fermer_applis: bool,
    pub exceptions: Vec<String>,
    pub graphismes: bool,
    pub processeur: bool,
    pub bureaux: bool,
    pub plein_ecran: bool,
    pub sans_vsync: bool,
    pub fermer_launcher: bool,
}

/// Le mode est-il allumé ?
pub fn actif() -> bool {
    settings::get_bool(settings::MODE_PERF, false)
}

pub fn options() -> Options {
    Options {
        fermer_applis: settings::get_bool(settings::PERF_APPLIS, false),
        exceptions: settings::get(settings::PERF_EXCEPTIONS).split(',').map(|s| s.trim().to_lowercase()).filter(|s| !s.is_empty()).collect(),
        graphismes: settings::get_bool(settings::PERF_GRAPHISMES, true),
        processeur: settings::get_bool(settings::PERF_PROCESSEUR, true),
        bureaux: settings::get_bool(settings::PERF_BUREAUX, false),
        plein_ecran: settings::get_bool(settings::PERF_PLEIN_ECRAN, true),
        sans_vsync: settings::get_bool(settings::PERF_VSYNC, true),
        fermer_launcher: settings::get_bool(settings::PERF_FERMER, false),
    }
}

/// Les options en vigueur pour cette partie (None : mode éteint).
pub fn pour_partie() -> Option<Options> {
    actif().then(options)
}

/// Exceptions : un nom d'exécutable par entrée (« discord.exe »), en minuscules, sans doublon.
pub fn ajouter_exception(nom: &str) {
    let nom = nom.trim().trim_matches('"').to_lowercase();
    let nom = Path::new(&nom).file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or(nom);
    if nom.is_empty() {
        return;
    }
    let nom = if nom.ends_with(".exe") { nom } else { format!("{nom}.exe") };
    let mut liste = options().exceptions;
    if !liste.contains(&nom) {
        liste.push(nom);
    }
    settings::set(settings::PERF_EXCEPTIONS, &liste.join(","));
}

pub fn retirer_exception(nom: &str) {
    let liste: Vec<String> = options().exceptions.into_iter().filter(|n| n != nom).collect();
    settings::set(settings::PERF_EXCEPTIONS, &liste.join(","));
}

// ───────────────────────── Graphismes ─────────────────────────

/// Les réglages d'options.txt (format « cle:valeur ») pour le maximum d'images par seconde.
fn reglages(o: &Options) -> Vec<(&'static str, &'static str)> {
    let mut r = Vec::new();
    if o.graphismes {
        r.extend([
            ("renderDistance", "8"),
            ("simulationDistance", "5"),
            ("menuBackgroundBlurriness", "0"),
            ("graphicsPreset", "\"custom\""),
            ("cutoutLeaves", "false"),
            ("improvedTransparency", "false"),
            ("chunkSectionFadeInTime", "0.0"),
            ("textureFiltering", "0"),
            ("maxAnisotropyBit", "0"),
            ("weatherRadius", "0"),
            ("cloudRange", "2"),
            ("vignette", "false"),
            ("glintStrength", "0.0"),
            ("screenEffectScale", "0.0"),
            ("fovEffectScale", "0.0"),
            ("darknessEffectScale", "0.0"),
            ("damageTiltStrength", "0.0"),
            ("showAutosaveIndicator", "false"),
            ("inactivityFpsLimit", "\"minimized\""),
            ("useNativeTransport", "true"),
            ("syncChunkWrites", "false"),
            ("graphicsMode", "0"),
            ("fancyGraphics", "false"),
            ("ao", "false"),
            ("renderClouds", "\"false\""),
            ("particles", "2"),
            ("entityShadows", "false"),
            ("biomeBlendRadius", "0"),
            ("mipmapLevels", "0"),
            ("entityDistanceScaling", "0.5"),
            ("maxFps", "260"),
            ("prioritizeChunkUpdates", "0"),
            ("bobView", "false"),
            ("enableVsync", "false"),
        ]);
    }
    if o.sans_vsync && !o.graphismes {
        r.push(("enableVsync", "false"));
    }
    if o.plein_ecran {
        r.push(("fullscreen", "true"));
    }
    r
}

/// options.txt avec ces réglages : les lignes existantes sont remplacées, les autres ajoutées.
pub fn appliquer_reglages(texte: &str, reglages: &[(&str, &str)]) -> String {
    let mut vus = vec![false; reglages.len()];
    let mut lignes: Vec<String> = texte
        .lines()
        .map(|l| {
            let cle = l.split(':').next().unwrap_or("");
            match reglages.iter().position(|(c, _)| *c == cle) {
                Some(i) => {
                    vus[i] = true;
                    format!("{}:{}", reglages[i].0, reglages[i].1)
                }
                None => l.to_string(),
            }
        })
        .collect();
    for (i, (c, v)) in reglages.iter().enumerate() {
        if !vus[i] {
            lignes.push(format!("{c}:{v}"));
        }
    }
    lignes.join("\n") + "\n"
}

/// Réécrit un fichier « cle:valeur » avec ces réglages (créé s'il manque).
fn ecrire_reglages(fichier: &Path, r: &[(&str, &str)], quoi: &str) {
    if r.is_empty() {
        return;
    }
    let texte = std::fs::read_to_string(fichier).unwrap_or_default();
    let nouveau = appliquer_reglages(&texte, r);
    if nouveau != texte {
        if let Some(d) = fichier.parent() {
            let _ = std::fs::create_dir_all(d);
        }
        match std::fs::write(fichier, nouveau) {
            Ok(()) => super::journal::info(&format!("{quoi} : réglages posés dans {}", fichier.display())),
            Err(e) => super::journal::info(&format!("{quoi} : {} non modifié ({e})", fichier.display())),
        }
    }
}

/// Horizon (horizon-graphics.txt), graphismes au plus bas : son préréglage le plus rapide, la mise
/// à l'échelle « Ultra Performance », et tout ce qui coûte sans servir au jeu (brouillard, LOD,
/// météo, textures animées, anticrénelage, HDR).
fn reglages_horizon(o: &Options) -> Vec<(&'static str, &'static str)> {
    let mut r = Vec::new();
    if o.graphismes {
        r.extend([
            ("preset", "full_performance"),
            ("lodDistance", "0"),
            ("farDetail", "reduced"),
            ("caveCulling", "true"),
            ("entityCulling", "async"),
            ("entityCullingPrecheck", "64"),
            ("particleCulling", "async"),
            ("leafCulling", "solid_aggressive"),
            ("opaqueIce", "true"),
            ("blockEntityCacheShulkerBoxes", "true"),
            ("blockEntityCacheSigns", "true"),
            ("blockEntityCacheDecoratedPots", "true"),
            ("blockEntityCacheBells", "true"),
            ("blockEntityCacheChests", "true"),
            ("blockEntityCacheBanners", "true"),
            ("blockEntityCacheCopperGolemStatues", "true"),
            ("batchTranslucent", "true"),
            ("gpuCulling", "auto"),
            ("ditherCutoutMips", "false"),
            ("shadowCache", "true"),
            ("dynamicResolution", "false"),
            ("resolutionScale", "100"),
            ("overlay", "off"),
            ("workers", "0"),
            ("fog", "false"),
            ("weather", "false"),
            ("animatedTextures", "false"),
            ("upscaling", "ultraPerformance"),
            ("upscalingSharpness", "100"),
            ("fxaa", "false"),
            ("taa", "false"),
            ("msaa4x", "false"),
            ("hdr", "false"),
            ("frameGeneration", "off"),
            ("batteryMode", "false"),
            ("pickedShaderPack", ""),
            ("blueMapRadius", "0"),
        ]);
    }
    if o.sans_vsync || o.graphismes {
        r.push(("presentMode", "immediate"));
    }
    r
}

/// Une valeur « cle = valeur » d'un fichier TOML (sans toucher aux sections ni aux commentaires) :
/// seulement les clés déjà présentes.
pub fn toml_poser(texte: &str, cle: &str, valeur: &str) -> String {
    let mut sortie: Vec<String> = Vec::new();
    for l in texte.lines() {
        let t = l.trim_start();
        let nom = t.split('=').next().unwrap_or("").trim();
        if !t.starts_with('#') && t.contains('=') && nom == cle {
            let retrait = &l[..l.len() - t.len()];
            sortie.push(format!("{retrait}{cle} = {valeur}"));
        } else {
            sortie.push(l.to_string());
        }
    }
    let mut s = sortie.join("\n");
    if texte.ends_with('\n') {
        s.push('\n');
    }
    s
}

/// Met à `false` ces booléens d'un JSON, à n'importe quelle profondeur, seulement s'ils existent.
fn json_couper(v: &mut serde_json::Value, cles: &[&str]) -> bool {
    let mut change = false;
    match v {
        serde_json::Value::Object(m) => {
            for (k, x) in m.iter_mut() {
                if cles.contains(&k.as_str()) && x.as_bool() == Some(true) {
                    *x = serde_json::Value::Bool(false);
                    change = true;
                } else {
                    change |= json_couper(x, cles);
                }
            }
        }
        serde_json::Value::Array(a) => {
            for x in a {
                change |= json_couper(x, cles);
            }
        }
        _ => {}
    }
    change
}

/// Les mods de rendu, quel que soit le chargeur : les LOD (Distant Horizons, Voxy) coupés, le
/// brouillard de Sodium Extra retiré. Rien n'est créé : seulement les fichiers déjà là.
fn mods_au_plus_bas(dossier: &Path) {
    let config = dossier.join("config");
    let dh = config.join("DistantHorizons.toml");
    if let Ok(texte) = std::fs::read_to_string(&dh) {
        let nouveau = toml_poser(&toml_poser(&texte, "quickEnableRendering", "false"), "enableDistantGeneration", "false");
        if nouveau != texte && std::fs::write(&dh, nouveau).is_ok() {
            super::journal::info("Mode performance : LOD de Distant Horizons coupés");
        }
    }
    for (nom, cles) in [("voxy-config.json", &["enabled", "enableRendering", "ingestEnabled"][..]), ("sodium-extra-options.json", &["fog", "multi_dimension_fog_control"][..])] {
        let f = config.join(nom);
        let Ok(texte) = std::fs::read_to_string(&f) else { continue };
        let Ok(mut v) = serde_json::from_str::<serde_json::Value>(&texte) else { continue };
        if json_couper(&mut v, cles) {
            if let Ok(t) = serde_json::to_string_pretty(&v) {
                if std::fs::write(&f, t).is_ok() {
                    super::journal::info(&format!("Mode performance : {nom} réglé au plus rapide"));
                }
            }
        }
    }
}

/// Pose les réglages du jeu dans options.txt de ce dossier de jeu (et ceux d'Horizon et des mods
/// de rendu, s'il y en a).
pub fn graphismes(dossier: &Path, o: &Options) {
    ecrire_reglages(&dossier.join("options.txt"), &reglages(o), "Mode performance");
    if dossier == super::horizon::dossier_jeu() || dossier.join("horizon-graphics.txt").is_file() {
        ecrire_reglages(&dossier.join("horizon-graphics.txt"), &reglages_horizon(o), "Mode performance (Horizon)");
    }
    if o.graphismes {
        mods_au_plus_bas(dossier);
    }
}

// ───────────────────────── Réglages de tous les joueurs ─────────────────────────

/// Version des réglages communs : à augmenter pour les reposer une fois chez tout le monde.
const REGLAGES_COMMUNS: &str = "1";

/// Avant 1.13 (LWJGL 2), les touches d'options.txt sont des numéros ; après, des noms. Les deux
/// suivent la position de la touche sur le clavier (pas la lettre imprimée) : la touche Z d'un
/// clavier AZERTY est « w », Q est « a », A est « q » et W est « z ».
pub fn touches_en_numeros(version: &str) -> bool {
    let v = version.trim();
    if v.starts_with('a') || v.starts_with('b') || v.starts_with("rd-") || v.starts_with('c') || v.starts_with("inf-") {
        return true;
    }
    let mut p = v.split(|c: char| !c.is_ascii_digit()).filter(|s| !s.is_empty()).map(|s| s.parse::<u32>().unwrap_or(0));
    matches!((p.next(), p.next()), (Some(1), Some(m)) if m < 13)
}

/// Les réglages posés une fois pour tous les joueurs (tous les chargeurs) : déplacement en ZQSD
/// (clavier AZERTY), sprint sur A, jeter sur W ; luminosité au maximum pour voir dans les grottes ;
/// et les réglages qui coûtent des images par seconde sans différence visible.
fn reglages_communs(numeros: bool) -> Vec<(&'static str, &'static str)> {
    let mut r = if numeros {
        // scancodes LWJGL 2 : Z=17, Q=30, S=31, D=32, A=16, W=44
        vec![("key_key.forward", "17"), ("key_key.left", "30"), ("key_key.back", "31"), ("key_key.right", "32"), ("key_key.sprint", "16"), ("key_key.drop", "44")]
    } else {
        vec![
            ("key_key.forward", "key.keyboard.w"),
            ("key_key.left", "key.keyboard.a"),
            ("key_key.back", "key.keyboard.s"),
            ("key_key.right", "key.keyboard.d"),
            ("key_key.sprint", "key.keyboard.q"),
            ("key_key.drop", "key.keyboard.z"),
        ]
    };
    r.extend([
        ("gamma", "1.0"),
        // mélange des biomes sur 3 × 3 au lieu de 5 × 5 : la même couleur à l'œil, moins de calcul
        ("biomeBlendRadius", "1"),
        // les fermes et les mobs au-delà de 8 chunks ne se voient pas
        ("simulationDistance", "8"),
        ("menuBackgroundBlurriness", "2"),
        ("skipMultiplayerWarning", "true"),
    ]);
    r
}

/// Pose une fois (par dossier de jeu) les réglages communs. Le joueur peut ensuite les changer en
/// jeu : ils ne sont reposés que si REGLAGES_COMMUNS change.
pub fn reglages_tous_les_joueurs(dossier: &Path, version: &str) {
    let temoin = dossier.join("sparnacraft-reglages.txt");
    if std::fs::read_to_string(&temoin).is_ok_and(|v| v.trim() == REGLAGES_COMMUNS) {
        return;
    }
    let fichier = dossier.join("options.txt");
    let texte = std::fs::read_to_string(&fichier).unwrap_or_default();
    // un options.txt déjà écrit en numéros (ancienne version) le reste
    let numeros = touches_en_numeros(version) || texte.lines().any(|l| l.starts_with("key_key.forward:") && l[16..].trim().parse::<i32>().is_ok());
    let mut r = reglages_communs(numeros);
    // le mode performance garde sa distance plus courte
    if texte.lines().any(|l| l.starts_with("simulationDistance:") && l[19..].trim().parse::<u32>().is_ok_and(|n| n < 8)) {
        r.retain(|(c, _)| *c != "simulationDistance");
    }
    ecrire_reglages(&fichier, &r, "Réglages SparnaCraft");
    // Horizon : son zoom est sur la position de W par défaut, où va « jeter »
    let extras = dossier.join("horizon-extras.txt");
    if let Ok(t) = std::fs::read_to_string(&extras) {
        if t.lines().any(|l| l == "zoomKey:key.keyboard.z") {
            ecrire_reglages(&extras, &[("zoomKey", "key.keyboard.c")], "Réglages SparnaCraft (Horizon)");
        }
    }
    let _ = std::fs::write(temoin, REGLAGES_COMMUNS);
}

// ───────────────────────── Applications ouvertes ─────────────────────────

/// Ce qui n'est jamais fermé : Windows, la sécurité, le Bluetooth, le son, les pilotes graphiques,
/// le jeu et le launcher.
const PROTEGES: &[&str] = &[
    "explorer.exe", "dwm.exe", "csrss.exe", "winlogon.exe", "lsass.exe", "services.exe", "svchost.exe", "sihost.exe",
    "taskmgr.exe", "systemsettings.exe", "shellexperiencehost.exe", "startmenuexperiencehost.exe", "searchhost.exe",
    "searchapp.exe", "textinputhost.exe", "applicationframehost.exe", "lockapp.exe", "ctfmon.exe", "runtimebroker.exe",
    "msmpeng.exe", "securityhealthsystray.exe", "securityhealthservice.exe", "smartscreen.exe", "nissrv.exe",
    "msseces.exe", "mpcmdrun.exe", "windowsdefender.exe", "securityhealthhost.exe",
    "bthudtask.exe", "btservice.exe", "bluetoothuserservice.exe", "fsquirt.exe",
    "audiodg.exe", "realtekaudioservice.exe", "rtkaudusvc64.exe", "ravcpl64.exe", "nahimicsvc64.exe",
    "nvcontainer.exe", "nvdisplay.container.exe", "nvidia share.exe", "nvidia overlay.exe", "radeonsoftware.exe",
    "amdrsserv.exe", "igfxem.exe", "igfxtray.exe", "conhost.exe", "openconsole.exe", "windowsterminal.exe",
    "java.exe", "javaw.exe", "horizon-client.exe", "horizon-prepare.exe",
];

/// Une application ouverte qu'on peut fermer.
#[derive(Clone, Debug)]
pub struct Appli {
    pub nom: String,
    /// ses processus qui ont une fenêtre ouverte
    pub pids: Vec<u32>,
}

fn protege(nom: &str, exceptions: &[String]) -> bool {
    let nom = nom.to_lowercase();
    nom == super::app_info::EXE.to_lowercase() || PROTEGES.contains(&nom.as_str()) || exceptions.contains(&nom)
}

/// Les applications qui ont une fenêtre ouverte (hors celles qu'on garde), une par programme.
#[cfg(windows)]
pub fn applis_ouvertes(exceptions: &[String]) -> Vec<Appli> {
    use windows_sys::Win32::Foundation::{CloseHandle, HWND, LPARAM};
    use windows_sys::Win32::System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION};
    use windows_sys::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindow, GetWindowTextLengthW, GetWindowThreadProcessId, IsWindowVisible, GW_OWNER};

    let mut pids: Vec<u32> = Vec::new();
    unsafe extern "system" fn rappel(hwnd: HWND, l: LPARAM) -> i32 {
        // SAFETY : `l` est le pointeur vers `pids`, vivant pendant tout EnumWindows.
        let pids = unsafe { &mut *(l as *mut Vec<u32>) };
        // SAFETY : fenêtre fournie par Windows pendant l'énumération.
        unsafe {
            if IsWindowVisible(hwnd) != 0 && GetWindow(hwnd, GW_OWNER).is_null() && GetWindowTextLengthW(hwnd) > 0 {
                let mut pid = 0u32;
                GetWindowThreadProcessId(hwnd, &mut pid);
                if pid != 0 && !pids.contains(&pid) {
                    pids.push(pid);
                }
            }
        }
        1
    }
    // SAFETY : rappel conforme à WNDENUMPROC ; le pointeur reste valide jusqu'au retour.
    unsafe { EnumWindows(Some(rappel), &mut pids as *mut _ as LPARAM) };
    let moi = std::process::id();
    let mut applis: Vec<Appli> = Vec::new();
    for pid in pids {
        if pid == moi {
            continue;
        }
        // SAFETY : handle ouvert en lecture limitée puis refermé ; tampon de la taille annoncée.
        let chemin = unsafe {
            let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if h.is_null() {
                continue;
            }
            let mut tampon = [0u16; 1024];
            let mut n = tampon.len() as u32;
            let ok = QueryFullProcessImageNameW(h, 0, tampon.as_mut_ptr(), &mut n);
            CloseHandle(h);
            if ok == 0 {
                continue;
            }
            String::from_utf16_lossy(&tampon[..n as usize])
        };
        let nom = Path::new(&chemin).file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        // tout ce qui vient du dossier de Windows est gardé
        let windows = chemin.to_lowercase().contains("\\windows\\") && !chemin.to_lowercase().contains("\\windowsapps\\");
        if nom.is_empty() || windows || protege(&nom, exceptions) {
            continue;
        }
        // une application par programme, avec tous ses processus qui ont une fenêtre
        match applis.iter_mut().find(|a| a.nom.eq_ignore_ascii_case(&nom)) {
            Some(a) => a.pids.push(pid),
            None => applis.push(Appli { nom, pids: vec![pid] }),
        }
    }
    applis.sort_by_key(|a| a.nom.to_lowercase());
    applis
}

#[cfg(not(windows))]
pub fn applis_ouvertes(_exceptions: &[String]) -> Vec<Appli> {
    Vec::new()
}

/// Ferme ces applications comme avec leur croix (WM_CLOSE à leurs fenêtres) : rien n'est tué, une
/// application qui a un travail non enregistré peut le demander.
#[cfg(windows)]
pub fn fermer_applis(applis: &[Appli]) {
    use windows_sys::Win32::Foundation::{HWND, LPARAM};
    use windows_sys::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, IsWindowVisible, PostMessageW, WM_CLOSE};
    let mut pids: Vec<u32> = applis.iter().flat_map(|a| a.pids.iter().copied()).collect();
    unsafe extern "system" fn rappel(hwnd: HWND, l: LPARAM) -> i32 {
        // SAFETY : `l` pointe vers la liste des pids, vivante pendant EnumWindows.
        let pids = unsafe { &*(l as *const Vec<u32>) };
        // SAFETY : fenêtre fournie par Windows ; WM_CLOSE est posté, pas envoyé (pas d'attente).
        unsafe {
            let mut pid = 0u32;
            GetWindowThreadProcessId(hwnd, &mut pid);
            if pids.contains(&pid) && IsWindowVisible(hwnd) != 0 {
                PostMessageW(hwnd, WM_CLOSE, 0, 0);
            }
        }
        1
    }
    // SAFETY : rappel conforme à WNDENUMPROC ; le pointeur reste valide jusqu'au retour.
    unsafe { EnumWindows(Some(rappel), &mut pids as *mut _ as LPARAM) };
    super::journal::info(&format!("Mode performance : fermeture demandée à {}", applis.iter().map(|a| a.nom.as_str()).collect::<Vec<_>>().join(", ")));
}

#[cfg(not(windows))]
pub fn fermer_applis(_applis: &[Appli]) {}

// ───────────────────────── Processeur ─────────────────────────

/// Plan d'alimentation « Performances élevées » de Windows.
const PLAN_PERFORMANCES: &str = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c";

#[cfg(windows)]
fn powercfg(args: &[&str]) -> Option<String> {
    use std::os::windows::process::CommandExt;
    let sortie = std::process::Command::new("powercfg").args(args).creation_flags(0x0800_0000).output().ok()?;
    sortie.status.success().then(|| String::from_utf8_lossy(&sortie.stdout).to_string())
}

/// Le GUID d'un plan dans la sortie de « powercfg /getactivescheme » (la langue de Windows change
/// le texte autour, pas le GUID).
pub fn guid_du_plan(texte: &str) -> Option<String> {
    texte.split_whitespace().find(|m| m.len() == 36 && m.chars().filter(|c| *c == '-').count() == 4).map(str::to_lowercase)
}

/// Passe en « Performances élevées » (sans droits administrateur) ; renvoie le plan d'avant, à
/// remettre après la partie. None : déjà dans ce plan, ou plan introuvable.
#[cfg(windows)]
pub fn processeur_a_fond() -> Option<String> {
    let avant = guid_du_plan(&powercfg(&["/getactivescheme"])?)?;
    if avant == PLAN_PERFORMANCES {
        return None;
    }
    // ce plan est parfois masqué sur les PC portables : on le recrée depuis le modèle de Windows
    if powercfg(&["/setactive", PLAN_PERFORMANCES]).is_none() {
        let copie = guid_du_plan(&powercfg(&["/duplicatescheme", PLAN_PERFORMANCES])?)?;
        powercfg(&["/setactive", &copie])?;
    }
    super::journal::info("Mode performance : plan d'alimentation « Performances élevées » pendant la partie");
    Some(avant)
}

#[cfg(not(windows))]
pub fn processeur_a_fond() -> Option<String> {
    None
}

/// Remet le plan d'alimentation d'avant la partie.
pub fn restaurer_plan(avant: &str) {
    #[cfg(windows)]
    if powercfg(&["/setactive", avant]).is_some() {
        super::journal::info("Mode performance : plan d'alimentation d'avant la partie remis");
    }
    #[cfg(not(windows))]
    let _ = avant;
}

/// Le jeu sur la carte graphique la plus puissante (PC portables avec deux cartes : Windows donne
/// sinon souvent la carte intégrée). Réglage de Windows par programme (Paramètres > Affichage >
/// Graphiques), posé dans le registre de l'utilisateur, sans droits administrateur.
pub fn gpu_puissant(exe: &Path) {
    #[cfg(windows)]
    {
        use winreg::enums::HKEY_CURRENT_USER;
        let Some(chemin) = exe.to_str() else { return };
        if !exe.is_absolute() {
            return;
        }
        let Ok((cle, _)) = winreg::RegKey::predef(HKEY_CURRENT_USER).create_subkey(r"Software\Microsoft\DirectX\UserGpuPreferences") else { return };
        if cle.get_value::<String, _>(chemin).is_ok_and(|v| v.contains("GpuPreference=2")) {
            return;
        }
        if cle.set_value(chemin, &"GpuPreference=2;").is_ok() {
            super::journal::info(&format!("Mode performance : {} sur la carte graphique la plus puissante", exe.display()));
        }
    }
    #[cfg(not(windows))]
    let _ = exe;
}

/// Le jeu en priorité haute : Windows lui donne le processeur avant les autres programmes.
pub fn priorite_haute(enfant: &std::process::Child) {
    #[cfg(windows)]
    {
        use std::os::windows::io::AsRawHandle;
        use windows_sys::Win32::System::Threading::{SetPriorityClass, HIGH_PRIORITY_CLASS};
        // SAFETY : handle du processus enfant, valide tant que `enfant` existe.
        unsafe { SetPriorityClass(enfant.as_raw_handle() as _, HIGH_PRIORITY_CLASS) };
    }
    #[cfg(not(windows))]
    let _ = enfant;
}

// ───────────────────────── Bureaux virtuels ─────────────────────────

/// Le nombre de bureaux virtuels de Windows (registre de l'Explorateur : 16 octets par bureau).
#[cfg(windows)]
pub fn nombre_de_bureaux() -> usize {
    use winreg::enums::HKEY_CURRENT_USER;
    let cle = winreg::RegKey::predef(HKEY_CURRENT_USER).open_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VirtualDesktops");
    cle.ok().and_then(|c| c.get_raw_value("VirtualDesktopIDs").ok()).map(|v| v.bytes.len() / 16).unwrap_or(1).max(1)
}

#[cfg(not(windows))]
pub fn nombre_de_bureaux() -> usize {
    1
}

/// Ferme les bureaux virtuels en trop, comme Ctrl + Windows + F4 : les fenêtres passent sur le
/// bureau d'à côté, rien n'est fermé.
#[cfg(windows)]
pub fn fermer_bureaux() {
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_KEYUP, VK_CONTROL, VK_F4, VK_LWIN};
    let n = nombre_de_bureaux();
    if n <= 1 {
        return;
    }
    let touche = |vk: u16, haut: bool| INPUT {
        r#type: INPUT_KEYBOARD,
        Anonymous: INPUT_0 { ki: KEYBDINPUT { wVk: vk, wScan: 0, dwFlags: if haut { KEYEVENTF_KEYUP } else { 0 }, time: 0, dwExtraInfo: 0 } },
    };
    for _ in 1..n {
        let suite = [touche(VK_CONTROL, false), touche(VK_LWIN, false), touche(VK_F4, false), touche(VK_F4, true), touche(VK_LWIN, true), touche(VK_CONTROL, true)];
        // SAFETY : tableau d'INPUT clavier de la taille annoncée.
        unsafe { SendInput(suite.len() as u32, suite.as_ptr(), std::mem::size_of::<INPUT>() as i32) };
        std::thread::sleep(std::time::Duration::from_millis(350));
    }
    super::journal::info(&format!("Mode performance : {} bureau(x) virtuel(s) fermé(s)", n - 1));
}

#[cfg(not(windows))]
pub fn fermer_bureaux() {}

// ───────────────────────── Conseils ─────────────────────────

/// Le PC est-il branché sur secteur ? None : pas de batterie (PC fixe) ou inconnu.
#[cfg(windows)]
pub fn sur_secteur() -> Option<bool> {
    use windows_sys::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    // SAFETY : structure initialisée à zéro, remplie par Windows.
    let mut s: SYSTEM_POWER_STATUS = unsafe { std::mem::zeroed() };
    if unsafe { GetSystemPowerStatus(&mut s) } == 0 || s.BatteryFlag == 128 || s.BatteryFlag == 255 {
        return None;
    }
    match s.ACLineStatus {
        0 => Some(false),
        1 => Some(true),
        _ => None,
    }
}

#[cfg(not(windows))]
pub fn sur_secteur() -> Option<bool> {
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn remplace_et_ajoute_les_reglages() {
        let texte = "version:3465\nrenderDistance:16\nfov:0.5\nenableVsync:true\n";
        let r = appliquer_reglages(texte, &[("renderDistance", "8"), ("enableVsync", "false"), ("fullscreen", "true")]);
        assert_eq!(r, "version:3465\nrenderDistance:8\nfov:0.5\nenableVsync:false\nfullscreen:true\n");
        assert_eq!(appliquer_reglages("", &[("maxFps", "260")]), "maxFps:260\n");
    }

    #[test]
    fn reglages_selon_les_options() {
        let mut o = Options { fermer_applis: false, exceptions: vec![], graphismes: true, processeur: false, bureaux: false, plein_ecran: false, sans_vsync: false, fermer_launcher: false };
        assert!(reglages(&o).contains(&("renderDistance", "8")));
        assert!(reglages_horizon(&o).contains(&("preset", "full_performance")));
        assert!(reglages_horizon(&o).contains(&("fog", "false")));
        assert!(!reglages(&o).iter().any(|(c, _)| *c == "fullscreen"));
        o.graphismes = false;
        o.sans_vsync = true;
        o.plein_ecran = true;
        assert_eq!(reglages(&o), vec![("enableVsync", "false"), ("fullscreen", "true")]);
    }

    #[test]
    fn touches_selon_la_version() {
        assert!(touches_en_numeros("1.12.2"));
        assert!(touches_en_numeros("1.8.9"));
        assert!(touches_en_numeros("b1.7.3"));
        assert!(!touches_en_numeros("1.13"));
        assert!(!touches_en_numeros("1.21.1"));
        assert!(!touches_en_numeros("26.3"));
        assert!(!touches_en_numeros("24w14a"));
        assert!(reglages_communs(false).contains(&("key_key.sprint", "key.keyboard.q")));
        assert!(reglages_communs(true).contains(&("key_key.forward", "17")));
        assert!(reglages_communs(false).contains(&("gamma", "1.0")));
    }

    #[test]
    fn reglages_communs_poses_une_fois() {
        let d = std::env::temp_dir().join(format!("sc-reglages-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        std::fs::write(d.join("options.txt"), "version:3955\nsimulationDistance:5\nkey_key.sprint:key.keyboard.left.control\n").unwrap();
        reglages_tous_les_joueurs(&d, "1.21.1");
        let t = std::fs::read_to_string(d.join("options.txt")).unwrap();
        assert!(t.contains("key_key.sprint:key.keyboard.q"));
        assert!(t.contains("simulationDistance:5"), "la distance du mode perf est gardée");
        // le joueur rechange sa touche : elle n'est plus touchée
        std::fs::write(d.join("options.txt"), "key_key.sprint:key.keyboard.left.control\n").unwrap();
        reglages_tous_les_joueurs(&d, "1.21.1");
        assert_eq!(std::fs::read_to_string(d.join("options.txt")).unwrap(), "key_key.sprint:key.keyboard.left.control\n");
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn coupe_les_lod_et_le_brouillard() {
        let t = "[client]\n\tquickEnableRendering = true\n# quickEnableRendering = true\n";
        assert_eq!(toml_poser(t, "quickEnableRendering", "false"), "[client]\n\tquickEnableRendering = false\n# quickEnableRendering = true\n");
        let mut v = serde_json::json!({"render_settings": {"fog": true, "fog_start": 100}, "enabled": true});
        assert!(json_couper(&mut v, &["fog", "enabled"]));
        assert_eq!(v["render_settings"]["fog"], false);
        assert_eq!(v["enabled"], false);
        assert!(!json_couper(&mut v, &["fog"]));
    }

    #[test]
    fn lit_le_guid_du_plan() {
        let fr = "GUID du mode de gestion de l'alimentation : 381b4222-f694-41f0-9685-ff5bb260df2e  (Utilisation normale)";
        assert_eq!(guid_du_plan(fr).as_deref(), Some("381b4222-f694-41f0-9685-ff5bb260df2e"));
        assert_eq!(guid_du_plan("rien"), None);
    }

    #[test]
    fn garde_windows_et_les_exceptions() {
        assert!(protege("Explorer.EXE", &[]));
        assert!(protege("MsMpEng.exe", &[]));
        assert!(protege("discord.exe", &["discord.exe".into()]));
        assert!(!protege("chrome.exe", &[]));
    }
}
