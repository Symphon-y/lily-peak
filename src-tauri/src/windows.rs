use tauri::{Monitor, PhysicalPosition, WebviewWindow};

use crate::config::{MonitorChoice, PositionAnchor, PositionConfig};

/// Re-assert always-on-top + (on macOS) all-spaces visibility for the overlay.
///
/// Windows can silently demote the topmost flag in several scenarios — a
/// focus-stealing app, `Win+D`, screen lock/unlock, UAC prompts — so we call
/// this after every `.show()` to keep the overlay reliably above everything.
/// `set_always_on_top(true)` is cheap and idempotent, so re-asserting on
/// every show is fine.
pub fn pin_overlay_topmost(window: &WebviewWindow) {
    let _ = window.set_always_on_top(true);
    #[cfg(target_os = "macos")]
    {
        let _ = window.set_visible_on_all_workspaces(true);
    }
}

/// Apply per-OS overlay window tweaks that aren't expressible in tauri.conf.json.
///
/// On macOS, plain `always_on_top: true` keeps the window above siblings on
/// the *same* Space, but a normal app window is hidden when the user enters
/// fullscreen on another Space. Tauri exposes the underlying NSWindow flag
/// via `set_visible_on_all_workspaces`, which corresponds to
/// `NSWindowCollectionBehaviorCanJoinAllSpaces` and lets the overlay follow
/// the user across Spaces and over fullscreen apps.
///
/// Windows and Linux behave correctly with the conf-time flags alone.
pub fn configure_overlay(window: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        let _ = window.set_visible_on_all_workspaces(true);
    }
    let _ = window;
}

pub fn position_overlay(window: &WebviewWindow, position: &PositionConfig) {
    let Some(monitor) = pick_monitor(window, position.monitor) else {
        return;
    };
    let Ok(size) = window.outer_size() else { return };
    let scale = monitor.scale_factor();
    let monitor_size = monitor.size();
    let monitor_pos = monitor.position();

    let off_x = (f64::from(position.offset_x) * scale) as i32;
    let off_y = (f64::from(position.offset_y) * scale) as i32;

    let (x, y) = match position.anchor {
        PositionAnchor::TopLeft => (monitor_pos.x + off_x, monitor_pos.y + off_y),
        PositionAnchor::TopCenter => (
            monitor_pos.x + (monitor_size.width as i32 - size.width as i32) / 2,
            monitor_pos.y + off_y,
        ),
        PositionAnchor::TopRight => (
            monitor_pos.x + monitor_size.width as i32 - size.width as i32 - off_x,
            monitor_pos.y + off_y,
        ),
        PositionAnchor::MidLeft => (
            monitor_pos.x + off_x,
            monitor_pos.y + (monitor_size.height as i32 - size.height as i32) / 2,
        ),
        PositionAnchor::Center => (
            monitor_pos.x + (monitor_size.width as i32 - size.width as i32) / 2,
            monitor_pos.y + (monitor_size.height as i32 - size.height as i32) / 2,
        ),
        PositionAnchor::MidRight => (
            monitor_pos.x + monitor_size.width as i32 - size.width as i32 - off_x,
            monitor_pos.y + (monitor_size.height as i32 - size.height as i32) / 2,
        ),
        PositionAnchor::BottomLeft => (
            monitor_pos.x + off_x,
            monitor_pos.y + monitor_size.height as i32 - size.height as i32 - off_y,
        ),
        PositionAnchor::BottomCenter => (
            monitor_pos.x + (monitor_size.width as i32 - size.width as i32) / 2,
            monitor_pos.y + monitor_size.height as i32 - size.height as i32 - off_y,
        ),
        PositionAnchor::BottomRight => (
            monitor_pos.x + monitor_size.width as i32 - size.width as i32 - off_x,
            monitor_pos.y + monitor_size.height as i32 - size.height as i32 - off_y,
        ),
    };

    let _ = window.set_position(PhysicalPosition::new(x, y));
}

fn pick_monitor(window: &WebviewWindow, choice: MonitorChoice) -> Option<Monitor> {
    match choice {
        MonitorChoice::Primary => window.primary_monitor().ok().flatten(),
        MonitorChoice::Secondary => {
            let primary = window.primary_monitor().ok().flatten();
            let monitors = window.available_monitors().ok()?;
            monitors
                .into_iter()
                .find(|m| match &primary {
                    Some(p) => m.position() != p.position(),
                    None => true,
                })
                .or_else(|| window.primary_monitor().ok().flatten())
        }
        // Active-window monitor is harder to compute portably; fall back to
        // primary for now and revisit when a real use case appears.
        MonitorChoice::ActiveWindow => window.primary_monitor().ok().flatten(),
    }
}
