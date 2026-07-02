use std::io::{BufRead, BufReader};
use std::os::windows::process::CommandExt;
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::sync::atomic::{AtomicBool, Ordering};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UxPlayConfig {
    pub device_name: String,
    pub resolution: String,
    pub fps: u32,
    pub bitrate: u32,
    pub port: u16,
}

#[derive(Debug, Serialize, Clone)]
pub struct StatusEvent {
    pub slot_id: String,
    pub status: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub device: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

pub struct SlotProcesses {
    pub uxplay: Option<Child>,
    pub beacon: Option<Child>,
}

pub type ProcessHandle = Arc<Mutex<SlotProcesses>>;

pub fn new_handle() -> ProcessHandle {
    Arc::new(Mutex::new(SlotProcesses { uxplay: None, beacon: None }))
}

pub fn start(
    slot_id: String,
    handle: ProcessHandle,
    uxplay_path: PathBuf,
    config: UxPlayConfig,
    app: AppHandle,
) -> Result<(), String> {
    stop_inner(&handle);

    // Find BLE beacon in same dir as uxplay-windows, or leapbtw/PATH
    let beacon_path = find_beacon_exe(&uxplay_path);
    let ble_file = beacon_path.as_ref().map(|_| {
        std::env::temp_dir().join(format!("mirrorhub_{}.ble", slot_id))
    });

    let mut args = build_args(&config);
    if let Some(ref path) = ble_file {
        args.push("-ble".to_string());
        args.push(path.to_string_lossy().to_string());
    }

    let mut child = Command::new(&uxplay_path)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .map_err(|e| format!("Не удалось запустить UxPlay: {e}"))?;

    let child_pid = child.id();
    let child_stdout = child.stdout.take();
    let child_stderr = child.stderr.take();

    // Launch BLE beacon alongside uxplay if available
    let beacon_child = if let (Some(bp), Some(bf)) = (&beacon_path, &ble_file) {
        Command::new(bp)
            .arg(bf)
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .ok()
    } else {
        None
    };

    {
        let mut guard = handle.lock().unwrap();
        guard.uxplay = Some(child);
        guard.beacon = beacon_child;
    }

    // Output-based detection — works if uxplay writes to stdout/stderr (console builds)
    let output_connected = Arc::new(AtomicBool::new(false));
    let pending = Arc::new(AtomicBool::new(false));

    if let Some(out) = child_stdout {
        let app_c = app.clone();
        let sid = slot_id.clone();
        let pend = pending.clone();
        let conn = output_connected.clone();
        std::thread::spawn(move || {
            watch_output(BufReader::new(out), app_c, sid, pend, conn);
        });
    }
    if let Some(err) = child_stderr {
        let app_c = app.clone();
        let sid = slot_id.clone();
        let pend = pending.clone();
        let conn = output_connected.clone();
        std::thread::spawn(move || {
            watch_output(BufReader::new(err), app_c, sid, pend, conn);
        });
    }

    // Netstat-based detection — fallback for Qt GUI builds where stdout is not piped
    {
        let app_c = app.clone();
        let handle_c = handle.clone();
        let sid = slot_id.clone();
        let conn = output_connected.clone();
        std::thread::spawn(move || {
            poll_connection(handle_c, app_c, child_pid, sid, conn);
        });
    }

    Ok(())
}

pub fn stop(handle: &ProcessHandle) {
    stop_inner(handle);
}

fn stop_inner(handle: &ProcessHandle) {
    if let Ok(mut guard) = handle.lock() {
        if let Some(mut child) = guard.uxplay.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
        if let Some(mut child) = guard.beacon.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

/// Parse stdout/stderr for connection events.
/// Works for console builds of uxplay; may receive nothing from Qt GUI builds.
fn watch_output(
    reader: impl BufRead,
    app: AppHandle,
    slot_id: String,
    pending: Arc<AtomicBool>,
    connected: Arc<AtomicBool>,
) {
    for line in reader.lines().flatten() {
        let t = line.trim();
        if t.contains("Accepted IPv4 client") || t.contains("Accepted IPv6 client") {
            pending.store(true, Ordering::SeqCst);
        } else if t.starts_with("Remote:") && pending.load(Ordering::SeqCst) {
            pending.store(false, Ordering::SeqCst);
            connected.store(true, Ordering::SeqCst);
            let ip = t.trim_start_matches("Remote:").trim();
            let device = if ip.is_empty() {
                "iPhone".to_string()
            } else {
                format!("iPhone ({})", ip)
            };
            let _ = app.emit("uxplay_status", StatusEvent {
                slot_id: slot_id.clone(),
                status: "connected".into(),
                device: Some(device),
                message: None,
            });
        } else if t.contains("Connection closed") {
            connected.store(false, Ordering::SeqCst);
            let _ = app.emit("uxplay_status", StatusEvent {
                slot_id: slot_id.clone(),
                status: "waiting".into(),
                device: None,
                message: None,
            });
        }
    }
}

/// Netstat-based connection polling — primary detection for Qt GUI uxplay-windows
/// where stdout/stderr pipes receive no output.
fn poll_connection(
    handle: ProcessHandle,
    app: AppHandle,
    pid: u32,
    slot_id: String,
    output_already_connected: Arc<AtomicBool>,
) {
    let mut was_connected = false;
    let mut miss_count: u32 = 0;
    const MISS_THRESHOLD: u32 = 3;

    loop {
        std::thread::sleep(std::time::Duration::from_secs(2));

        // Check if process is still alive
        let alive = {
            let mut guard = handle.lock().unwrap();
            match guard.uxplay.as_mut().map(|c| c.try_wait()) {
                Some(Ok(Some(_))) => {
                    // Process exited
                    guard.uxplay = None;
                    if let Some(mut b) = guard.beacon.take() {
                        let _ = b.kill();
                        let _ = b.wait();
                    }
                    false
                }
                Some(Ok(None)) => true,
                _ => false,
            }
        };

        if !alive {
            let _ = app.emit("uxplay_status", StatusEvent {
                slot_id: slot_id.clone(),
                status: "stopped".into(),
                device: None,
                message: None,
            });
            break;
        }

        // Skip netstat detection if output parsing already handles connection events
        if output_already_connected.load(Ordering::SeqCst) {
            continue;
        }

        let (connected, remote_ip) = check_tcp_by_pid(pid);

        if connected {
            miss_count = 0;
            if !was_connected {
                was_connected = true;
                let device = remote_ip
                    .map(|ip| format!("iPhone ({})", ip))
                    .or(Some("iPhone".to_string()));
                let _ = app.emit("uxplay_status", StatusEvent {
                    slot_id: slot_id.clone(),
                    status: "connected".into(),
                    device,
                    message: None,
                });
            }
        } else {
            miss_count += 1;
            if was_connected && miss_count >= MISS_THRESHOLD {
                was_connected = false;
                miss_count = 0;
                let _ = app.emit("uxplay_status", StatusEvent {
                    slot_id: slot_id.clone(),
                    status: "waiting".into(),
                    device: None,
                    message: None,
                });
            }
        }
    }
}

fn check_tcp_by_pid(pid: u32) -> (bool, Option<String>) {
    let output = match Command::new("netstat")
        .args(["-n", "-o"])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
    {
        Ok(o) => o,
        Err(_) => return (false, None),
    };

    let text = String::from_utf8_lossy(&output.stdout);
    let pid_str = pid.to_string();

    for line in text.lines() {
        if !line.contains("ESTABLISHED") { continue; }
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() < 5 { continue; }
        let foreign = parts[2];
        let line_pid = parts[4];
        if is_loopback(foreign) { continue; }
        if line_pid == pid_str {
            let ip = foreign.rsplit_once(':').map(|(ip, _)| ip.to_string());
            return (true, ip);
        }
    }
    (false, None)
}

fn is_loopback(addr: &str) -> bool {
    addr.starts_with("127.") || addr.starts_with("[::1]")
}

/// Find uxplay-bluetooth-beacon.exe: same dir as uxplay, leapbtw AppData, or PATH.
fn find_beacon_exe(uxplay_path: &PathBuf) -> Option<PathBuf> {
    const BEACON: &str = "uxplay-bluetooth-beacon.exe";

    // Same directory as uxplay-windows.exe (works when we have full path)
    if let Some(dir) = uxplay_path.parent().filter(|p| !p.as_os_str().is_empty()) {
        let c = dir.join(BEACON);
        if c.is_file() {
            return Some(c);
        }
    }

    // leapbtw's AppData installation
    if let Ok(appdata) = std::env::var("APPDATA") {
        let c = PathBuf::from(appdata).join("leapbtw").join("uxplay-windows").join(BEACON);
        if c.is_file() {
            return Some(c);
        }
    }

    // Anywhere in PATH
    std::env::var_os("PATH").and_then(|paths| {
        std::env::split_paths(&paths)
            .map(|d| d.join(BEACON))
            .find(|p| p.is_file())
    })
}

fn build_args(config: &UxPlayConfig) -> Vec<String> {
    let (w, h) = parse_resolution(&config.resolution);
    vec![
        "-n".to_string(), config.device_name.clone(),
        "-s".to_string(), format!("{w}x{h}@{}", config.fps),
        "-fps".to_string(), config.fps.to_string(),
        "-vs".to_string(), "d3d11videosink".to_string(),
        "-p".to_string(), config.port.to_string(),
        "-d".to_string(),
    ]
}

fn parse_resolution(res: &str) -> (u32, u32) {
    let parts: Vec<&str> = res.split('x').collect();
    if parts.len() == 2 {
        let w = parts[0].parse().unwrap_or(1920);
        let h = parts[1].parse().unwrap_or(1080);
        return (w, h);
    }
    (1920, 1080)
}
