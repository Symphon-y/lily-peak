use std::str::FromStr;

use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

use crate::windows;

pub fn register(app: &AppHandle, shortcut_str: &str) -> anyhow::Result<()> {
    let shortcut = Shortcut::from_str(shortcut_str)
        .map_err(|e| anyhow::anyhow!("invalid hotkey '{shortcut_str}': {e}"))?;

    let manager = app.global_shortcut();
    // Best-effort unregister of any prior bindings before re-registering.
    let _ = manager.unregister_all();

    manager
        .on_shortcut(shortcut, {
            let app = app.clone();
            move |_app, _shortcut, event| {
                if event.state() == ShortcutState::Pressed {
                    toggle_overlay(&app);
                }
            }
        })
        .map_err(|e| anyhow::anyhow!("failed to register global shortcut: {e}"))?;
    Ok(())
}

pub fn toggle_overlay(app: &AppHandle) {
    let Some(window) = app.get_webview_window("overlay") else {
        return;
    };
    let visible = window.is_visible().unwrap_or(false);
    if visible {
        let _ = window.hide();
        let _ = app.emit("visibility-changed", false);
    } else {
        let _ = window.show();
        windows::pin_overlay_topmost(&window);
        let _ = app.emit("visibility-changed", true);
    }
}
