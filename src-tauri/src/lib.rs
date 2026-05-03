mod config;
mod hid;
mod hotkey;
mod input;
mod keymap;
mod state;
mod tray;
mod windows;

use std::sync::Mutex;

use crate::config::{AppConfig, ConfigState, StartupMode};
use crate::input::pressed::{HeldKeysState, Modifiers};
use crate::keymap::{Keymap, KeymapState};
use crate::state::AppState;
use tauri::{Emitter, Manager, State};
use tauri_plugin_autostart::{ManagerExt, MacosLauncher};

#[tauri::command]
fn ping(name: &str) -> String {
    format!("pong from rust ({name})")
}

#[tauri::command]
fn show_window(app: tauri::AppHandle, label: &str) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(label) {
        window.show().map_err(|e| e.to_string())?;
        if label == "overlay" {
            // Re-assert topmost; never steal focus for the overlay.
            windows::pin_overlay_topmost(&window);
        } else {
            window.set_focus().map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[tauri::command]
fn hide_window(app: tauri::AppHandle, label: &str) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(label) {
        window.hide().map_err(|e| e.to_string())?;
        if label == "overlay" {
            app.emit("visibility-changed", false)
                .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[tauri::command]
fn toggle_overlay(app: tauri::AppHandle) {
    hotkey::toggle_overlay(&app);
}

#[tauri::command]
fn get_keymap(state: State<KeymapState>) -> Keymap {
    state.0.lock().unwrap().clone()
}

#[tauri::command]
fn save_keymap(
    app: tauri::AppHandle,
    state: State<KeymapState>,
    keymap: Keymap,
) -> Result<Keymap, String> {
    keymap::save(&app, &keymap)?;
    *state.0.lock().unwrap() = keymap.clone();
    app.emit("keymap-changed", &keymap)
        .map_err(|e| e.to_string())?;
    Ok(keymap)
}

#[tauri::command]
fn get_active_layer(state: State<AppState>) -> usize {
    *state.current_layer.lock().unwrap()
}

#[tauri::command]
fn set_active_layer(
    app: tauri::AppHandle,
    state: State<AppState>,
    layer: usize,
) -> Result<(), String> {
    *state.current_layer.lock().unwrap() = layer;
    app.emit("layer-changed", layer).map_err(|e| e.to_string())?;
    // Held keys may resolve to different positions on the new layer.
    input::pressed::re_emit(&app);
    Ok(())
}

#[tauri::command]
fn get_pressed_keys(app: tauri::AppHandle) -> Vec<String> {
    input::pressed::current_positions(&app)
}

#[tauri::command]
fn get_modifiers(app: tauri::AppHandle) -> Modifiers {
    input::pressed::current_modifiers(&app)
}

#[tauri::command]
fn get_config(state: State<ConfigState>) -> AppConfig {
    state.0.lock().unwrap().clone()
}

#[tauri::command]
fn set_config(
    app: tauri::AppHandle,
    state: State<ConfigState>,
    new_config: AppConfig,
) -> Result<AppConfig, String> {
    let prev = {
        let mut current = state.0.lock().unwrap();
        let prev = current.clone();
        *current = new_config.clone();
        prev
    };

    config::save(&app, &new_config)?;

    if prev.hotkey != new_config.hotkey {
        hotkey::register(&app, &new_config.hotkey).map_err(|e| e.to_string())?;
    }
    if prev.position != new_config.position {
        if let Some(overlay) = app.get_webview_window("overlay") {
            windows::position_overlay(&overlay, &new_config.position);
        }
    }
    if prev.autostart != new_config.autostart {
        let manager = app.autolaunch();
        let result = if new_config.autostart {
            manager.enable()
        } else {
            manager.disable()
        };
        if let Err(err) = result {
            eprintln!("autostart toggle failed: {err}");
        }
    }

    app.emit("config-changed", &new_config)
        .map_err(|e| e.to_string())?;

    Ok(new_config)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        .manage(AppState::default())
        .manage(HeldKeysState::default())
        .invoke_handler(tauri::generate_handler![
            ping,
            show_window,
            hide_window,
            toggle_overlay,
            get_keymap,
            save_keymap,
            get_active_layer,
            set_active_layer,
            get_pressed_keys,
            get_modifiers,
            get_config,
            set_config,
        ])
        .setup(|app| {
            let cfg = config::load(app.handle());
            let initial_visible = matches!(cfg.startup, StartupMode::Visible);
            let position = cfg.position;
            let hotkey_str = cfg.hotkey.clone();
            app.manage(ConfigState(Mutex::new(cfg)));

            let keymap = keymap::load_lily58_with_user_override(app.handle())
                .expect("failed to load lily58 keymap");
            app.manage(KeymapState(Mutex::new(keymap)));

            if let Some(overlay) = app.get_webview_window("overlay") {
                windows::configure_overlay(&overlay);
                windows::position_overlay(&overlay, &position);
                overlay.show()?;
                windows::pin_overlay_topmost(&overlay);
                let _ = app.emit("visibility-changed", true);
                if !initial_visible {
                    // Honour startup=hidden: hide after the initial show so
                    // the renderer has had a chance to lay out at least once.
                    let _ = overlay.hide();
                    let _ = app.emit("visibility-changed", false);
                }
            }
            hotkey::register(app.handle(), &hotkey_str)?;
            tray::build(app.handle())?;
            input::pressed::spawn_listener(app.handle().clone());
            hid::spawn_listener(app.handle().clone());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
