#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod deps;
mod uxplay;

use std::collections::HashMap;
use tauri::{AppHandle, Emitter, State};
use uxplay::{ProcessHandle, StatusEvent, UxPlayConfig};

struct AppState {
    handles: std::sync::Mutex<HashMap<String, ProcessHandle>>,
}

#[tauri::command]
fn check_dependencies() -> deps::DepsStatus {
    deps::check_all()
}

#[tauri::command]
async fn start_slot(
    slot_id: String,
    config: UxPlayConfig,
    state: State<'_, AppState>,
    app: AppHandle,
) -> Result<(), String> {
    let uxplay_path = deps::find_uxplay()
        .ok_or_else(|| "uxplay.exe не найден. Скачайте и положите рядом с приложением.".to_string())?;

    let handle = {
        let mut handles = state.handles.lock().unwrap();
        handles.entry(slot_id.clone()).or_insert_with(uxplay::new_handle).clone()
    };

    let _ = app.emit("uxplay_status", StatusEvent {
        slot_id: slot_id.clone(),
        status: "waiting".into(),
        device: None,
        message: None,
    });

    uxplay::start(slot_id, handle, uxplay_path, config, app)
}

#[tauri::command]
async fn stop_slot(
    slot_id: String,
    state: State<'_, AppState>,
    app: AppHandle,
) -> Result<(), String> {
    let handle = {
        let handles = state.handles.lock().unwrap();
        handles.get(&slot_id).cloned()
    };

    if let Some(h) = handle {
        uxplay::stop(&h);
        let _ = app.emit("uxplay_status", StatusEvent {
            slot_id,
            status: "stopped".into(),
            device: None,
            message: None,
        });
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .manage(AppState {
            handles: std::sync::Mutex::new(HashMap::new()),
        })
        .invoke_handler(tauri::generate_handler![
            check_dependencies,
            start_slot,
            stop_slot,
        ])
        .run(tauri::generate_context!())
        .expect("Ошибка запуска приложения");
}
