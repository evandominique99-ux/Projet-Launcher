//! L'icône SparnaCraft sur la fenêtre du jeu, quel que soit le jeu lancé (Vanilla, Fabric, Forge,
//! NeoForge, Horizon) et sa version : le launcher retrouve la fenêtre du processus du jeu dès
//! qu'elle s'ouvre et lui donne l'icône du launcher (barre de titre, barre des tâches, Alt+Tab).
//! Le jeu pose la sienne au démarrage : on la remplace plusieurs fois pendant les premières
//! secondes, puis de temps en temps tant que la partie dure.

/// Suit la fenêtre du processus `pid` dans un fil à part.
pub fn suivre(pid: u32) {
    #[cfg(windows)]
    std::thread::spawn(move || boucle(pid));
    #[cfg(not(windows))]
    let _ = pid;
}

#[cfg(windows)]
fn boucle(pid: u32) {
    use windows_sys::Win32::UI::Shell::ExtractIconExW;
    use windows_sys::Win32::UI::WindowsAndMessaging::{DestroyIcon, HICON};

    let Ok(exe) = std::env::current_exe() else { return };
    let chemin: Vec<u16> = exe.as_os_str().encode_wide_nul();
    let mut grande: HICON = std::ptr::null_mut();
    let mut petite: HICON = std::ptr::null_mut();
    // SAFETY : chemin terminé par un zéro, pointeurs vers une icône chacun.
    unsafe { ExtractIconExW(chemin.as_ptr(), 0, &mut grande, &mut petite, 1) };
    if grande.is_null() && petite.is_null() {
        return;
    }
    // 3 minutes au plus pour que la fenêtre s'ouvre (premier lancement d'un gros modpack), puis on
    // la remet de temps en temps (le jeu peut la reposer en changeant de mode d'affichage)
    let debut = std::time::Instant::now();
    let mut posee = 0u32;
    while debut.elapsed() < std::time::Duration::from_secs(3 * 3600) && processus_vivant(pid) {
        let fenetres = fenetres_de(pid);
        if !fenetres.is_empty() {
            for &f in &fenetres {
                poser(f, grande, petite);
            }
            posee += 1;
        } else if posee == 0 && debut.elapsed() > std::time::Duration::from_secs(180) {
            break;
        }
        let pause = if posee < 15 { 1 } else { 20 };
        std::thread::sleep(std::time::Duration::from_secs(pause));
    }
    // SAFETY : icônes créées par ExtractIconExW, détruites une fois.
    unsafe {
        if !grande.is_null() {
            DestroyIcon(grande);
        }
        if !petite.is_null() {
            DestroyIcon(petite);
        }
    }
}

#[cfg(windows)]
trait EnLarge {
    fn encode_wide_nul(&self) -> Vec<u16>;
}
#[cfg(windows)]
impl EnLarge for std::ffi::OsStr {
    fn encode_wide_nul(&self) -> Vec<u16> {
        use std::os::windows::ffi::OsStrExt;
        self.encode_wide().chain(std::iter::once(0)).collect()
    }
}

#[cfg(windows)]
fn processus_vivant(pid: u32) -> bool {
    use windows_sys::Win32::Foundation::{CloseHandle, STILL_ACTIVE};
    use windows_sys::Win32::System::Threading::{GetExitCodeProcess, OpenProcess, PROCESS_QUERY_LIMITED_INFORMATION};
    // SAFETY : handle ouvert en lecture limitée puis refermé.
    unsafe {
        let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if h.is_null() {
            return false;
        }
        let mut code = 0u32;
        let ok = GetExitCodeProcess(h, &mut code);
        CloseHandle(h);
        ok != 0 && code == STILL_ACTIVE as u32
    }
}

/// Les fenêtres principales (visibles, sans propriétaire) de ce processus.
#[cfg(windows)]
fn fenetres_de(pid: u32) -> Vec<windows_sys::Win32::Foundation::HWND> {
    use windows_sys::Win32::Foundation::{HWND, LPARAM};
    use windows_sys::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindow, GetWindowThreadProcessId, IsWindowVisible, GW_OWNER};
    struct Recherche {
        pid: u32,
        trouvees: Vec<HWND>,
    }
    unsafe extern "system" fn rappel(hwnd: HWND, l: LPARAM) -> i32 {
        // SAFETY : `l` pointe vers la recherche, vivante pendant EnumWindows.
        let r = unsafe { &mut *(l as *mut Recherche) };
        // SAFETY : fenêtre fournie par Windows pendant l'énumération.
        unsafe {
            let mut pid = 0u32;
            GetWindowThreadProcessId(hwnd, &mut pid);
            if pid == r.pid && IsWindowVisible(hwnd) != 0 && GetWindow(hwnd, GW_OWNER).is_null() {
                r.trouvees.push(hwnd);
            }
        }
        1
    }
    let mut r = Recherche { pid, trouvees: Vec::new() };
    // SAFETY : rappel conforme à WNDENUMPROC ; le pointeur reste valide jusqu'au retour.
    unsafe { EnumWindows(Some(rappel), &mut r as *mut _ as LPARAM) };
    r.trouvees
}

#[cfg(windows)]
fn poser(f: windows_sys::Win32::Foundation::HWND, grande: windows_sys::Win32::UI::WindowsAndMessaging::HICON, petite: windows_sys::Win32::UI::WindowsAndMessaging::HICON) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{SendMessageTimeoutW, ICON_BIG, ICON_SMALL, SMTO_ABORTIFHUNG, WM_SETICON};
    let mut retour = 0usize;
    // SAFETY : fenêtre d'un autre processus ; WM_SETICON avec un délai (un jeu figé ne bloque pas).
    unsafe {
        if !grande.is_null() {
            SendMessageTimeoutW(f, WM_SETICON, ICON_BIG as usize, grande as isize, SMTO_ABORTIFHUNG, 500, &mut retour);
        }
        if !petite.is_null() {
            SendMessageTimeoutW(f, WM_SETICON, ICON_SMALL as usize, petite as isize, SMTO_ABORTIFHUNG, 500, &mut retour);
        }
    }
}
