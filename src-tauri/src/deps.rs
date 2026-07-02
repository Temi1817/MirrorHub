use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DepsStatus {
    pub bonjour: bool,
    pub gstreamer: bool,
    pub uxplay: bool,
}

pub fn check_all() -> DepsStatus {
    let uxplay_path = find_uxplay();
    let using_bundled = uxplay_path
        .as_ref()
        .map(|p| is_uxplay_windows(p))
        .unwrap_or(false);

    DepsStatus {
        // uxplay-windows bundles mDNSResponder — no external Bonjour needed
        bonjour: using_bundled || check_bonjour(),
        // uxplay-windows bundles GStreamer — no separate install needed
        gstreamer: using_bundled || check_gstreamer(),
        uxplay: uxplay_path.is_some(),
    }
}

fn is_uxplay_windows(path: &PathBuf) -> bool {
    path.file_name()
        .and_then(|n| n.to_str())
        .map(|n| n.to_lowercase().contains("uxplay-windows"))
        .unwrap_or(false)
}

/// Check Apple Bonjour / mDNS service (needed only for original uxplay.exe).
fn check_bonjour() -> bool {
    #[cfg(target_os = "windows")]
    {
        for service in &["Bonjour Service", "mDNSResponder"] {
            if let Ok(out) = std::process::Command::new("sc")
                .args(["query", service])
                .output()
            {
                if String::from_utf8_lossy(&out.stdout).contains("RUNNING") {
                    return true;
                }
            }
        }
        false
    }
    #[cfg(target_os = "macos")]
    { true }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("systemctl")
            .args(["is-active", "--quiet", "avahi-daemon"])
            .status()
            .map(|s| s.success())
            .unwrap_or(false)
    }
}

/// Check if GStreamer runtime is installed (needed only for original uxplay.exe).
fn check_gstreamer() -> bool {
    #[cfg(target_os = "windows")]
    {
        for key in &[
            r"HKLM\SOFTWARE\GStreamer1.0",
            r"HKLM\SOFTWARE\WOW6432Node\GStreamer1.0",
        ] {
            if let Ok(out) = std::process::Command::new("reg")
                .args(["query", key])
                .output()
            {
                if out.status.success() {
                    return true;
                }
            }
        }
        which_in_path("gst-launch-1.0.exe")
    }
    #[cfg(not(target_os = "windows"))]
    { which_in_path("gst-launch-1.0") }
}

fn which_in_path(exe: &str) -> bool {
    find_in_path(exe).is_some()
}

/// Find uxplay binary: prefers uxplay-windows.exe, falls back to uxplay.exe.
pub fn find_uxplay() -> Option<PathBuf> {
    let candidates = if cfg!(target_os = "windows") {
        vec!["uxplay-windows.exe", "uxplay.exe"]
    } else {
        vec!["uxplay"]
    };

    for name in &candidates {
        if let Some(path) = find_exe(name) {
            return Some(path);
        }
    }
    None
}

fn find_exe(exe: &str) -> Option<PathBuf> {
    // 1. Same directory as our executable
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(dir) = exe_path.parent() {
            let c = dir.join(exe);
            if c.is_file() {
                return Some(c);
            }
        }
    }

    // 2. Common install locations (Windows)
    #[cfg(target_os = "windows")]
    {
        let install_dirs = [
            r"C:\Program Files\uxplay-windows",
            r"C:\Program Files (x86)\uxplay-windows",
        ];
        for dir in &install_dirs {
            let c = PathBuf::from(dir).join(exe);
            if c.is_file() {
                return Some(c);
            }
        }
        // User-level AppData install
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            let c = PathBuf::from(&local).join("Programs").join("uxplay-windows").join(exe);
            if c.is_file() {
                return Some(c);
            }
        }
        // leapbtw installation (bundles uxplay-windows + beacon in AppData)
        if let Ok(appdata) = std::env::var("APPDATA") {
            let c = PathBuf::from(appdata).join("leapbtw").join("uxplay-windows").join(exe);
            if c.is_file() {
                return Some(c);
            }
        }
    }

    // 3. PATH — return full absolute path so callers can find sibling executables
    if let Some(full) = find_in_path(exe) {
        return Some(full);
    }

    None
}

fn find_in_path(exe: &str) -> Option<PathBuf> {
    std::env::var_os("PATH").and_then(|paths| {
        std::env::split_paths(&paths)
            .map(|d| d.join(exe))
            .find(|p| p.is_file())
    })
}
