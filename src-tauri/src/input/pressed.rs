use std::collections::HashSet;
use std::sync::Mutex;
use std::thread;

use rdev::{listen, EventType, Key};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::keymap::{Keymap, KeymapState};
use crate::state::AppState;

#[derive(Debug, Clone, Copy, Default, Serialize, PartialEq, Eq)]
pub struct Modifiers {
    pub shift: bool,
    pub ctrl: bool,
    pub alt: bool,
    pub gui: bool,
}

/// Map an rdev key to the literal label the OS reports for it. We do not try
/// to infer the user's intent (e.g. resolve `Shift+Comma` to `<`); intent
/// belongs in the firmware. Highlights are a faithful echo of OS keycodes.
fn keycode_labels(key: Key) -> &'static [&'static str] {
    match key {
        // Number row
        Key::Num1 => &["1"],
        Key::Num2 => &["2"],
        Key::Num3 => &["3"],
        Key::Num4 => &["4"],
        Key::Num5 => &["5"],
        Key::Num6 => &["6"],
        Key::Num7 => &["7"],
        Key::Num8 => &["8"],
        Key::Num9 => &["9"],
        Key::Num0 => &["0"],
        Key::Minus => &["-"],
        Key::Equal => &["="],
        Key::BackQuote => &["`"],
        Key::Escape => &["Esc"],

        // Top alpha row
        Key::Tab => &["Tab"],
        Key::KeyQ => &["Q"],
        Key::KeyW => &["W"],
        Key::KeyE => &["E"],
        Key::KeyR => &["R"],
        Key::KeyT => &["T"],
        Key::KeyY => &["Y"],
        Key::KeyU => &["U"],
        Key::KeyI => &["I"],
        Key::KeyO => &["O"],
        Key::KeyP => &["P"],
        Key::LeftBracket => &["["],
        Key::RightBracket => &["]"],
        Key::BackSlash => &["\\"],

        // Home row
        Key::CapsLock => &["Caps"],
        Key::KeyA => &["A"],
        Key::KeyS => &["S"],
        Key::KeyD => &["D"],
        Key::KeyF => &["F"],
        Key::KeyG => &["G"],
        Key::KeyH => &["H"],
        Key::KeyJ => &["J"],
        Key::KeyK => &["K"],
        Key::KeyL => &["L"],
        Key::SemiColon => &[";"],
        Key::Quote => &["'"],
        Key::Return => &["Enter", "Return"],

        // Bottom alpha row
        Key::ShiftLeft | Key::ShiftRight => &["Shift"],
        Key::KeyZ => &["Z"],
        Key::KeyX => &["X"],
        Key::KeyC => &["C"],
        Key::KeyV => &["V"],
        Key::KeyB => &["B"],
        Key::KeyN => &["N"],
        Key::KeyM => &["M"],
        Key::Comma => &[","],
        Key::Dot => &["."],
        Key::Slash => &["/"],

        // Modifiers / thumbs
        Key::ControlLeft | Key::ControlRight => &["Ctrl"],
        Key::Alt | Key::AltGr => &["Alt"],
        Key::MetaLeft | Key::MetaRight => &["Gui", "Meta", "Cmd"],
        Key::Space => &["Spc", "Space"],
        Key::Backspace => &["Bsp", "Backspace"],
        Key::Delete => &["Del", "Delete"],

        // Navigation cluster
        Key::UpArrow => &["↑", "Up"],
        Key::DownArrow => &["↓", "Down"],
        Key::LeftArrow => &["←", "Left"],
        Key::RightArrow => &["→", "Right"],
        Key::Home => &["Home"],
        Key::End => &["End"],
        Key::PageUp => &["PgUp"],
        Key::PageDown => &["PgDn"],

        // Function row
        Key::F1 => &["F1"],
        Key::F2 => &["F2"],
        Key::F3 => &["F3"],
        Key::F4 => &["F4"],
        Key::F5 => &["F5"],
        Key::F6 => &["F6"],
        Key::F7 => &["F7"],
        Key::F8 => &["F8"],
        Key::F9 => &["F9"],
        Key::F10 => &["F10"],
        Key::F11 => &["F11"],
        Key::F12 => &["F12"],

        // Numpad — distinct OS keycodes from QMK's KC_KP_* family
        Key::Kp0 => &["0"],
        Key::Kp1 => &["1"],
        Key::Kp2 => &["2"],
        Key::Kp3 => &["3"],
        Key::Kp4 => &["4"],
        Key::Kp5 => &["5"],
        Key::Kp6 => &["6"],
        Key::Kp7 => &["7"],
        Key::Kp8 => &["8"],
        Key::Kp9 => &["9"],
        Key::KpMultiply => &["*"],
        Key::KpMinus => &["-"],
        Key::KpPlus => &["+"],
        Key::KpDivide => &["/"],
        Key::KpReturn => &["Enter", "Return"],
        Key::KpDelete => &["."],

        _ => &[],
    }
}

fn positions_for_labels(keymap: &Keymap, layer_idx: usize, labels: &[&str]) -> Vec<String> {
    let Some(layer) = keymap.layers.get(layer_idx) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for (pos, def) in &layer.keys {
        if def.label.is_empty() {
            continue;
        }
        let main_match = labels.iter().any(|l| l.eq_ignore_ascii_case(&def.label));
        let sub_match = def
            .sub
            .as_deref()
            .map(|s| labels.iter().any(|l| l.eq_ignore_ascii_case(s)))
            .unwrap_or(false);
        if main_match || sub_match {
            out.push(pos.clone());
        }
    }
    out
}

/// Backend-retained state of which physical OS keys are currently held.
#[derive(Default)]
pub struct HeldKeysState(pub Mutex<HashSet<Key>>);

/// Resolve the current held key set against the active layer of the keymap
/// and produce position strings the overlay knows how to highlight.
pub fn current_positions(app: &AppHandle) -> Vec<String> {
    let Some(held_state) = app.try_state::<HeldKeysState>() else {
        return Vec::new();
    };
    let Some(keymap_state) = app.try_state::<KeymapState>() else {
        return Vec::new();
    };
    let layer_idx = app
        .try_state::<AppState>()
        .map(|s| *s.current_layer.lock().unwrap())
        .unwrap_or(0);

    let held_snapshot: Vec<Key> = held_state.0.lock().unwrap().iter().copied().collect();
    let keymap_snapshot = keymap_state.0.lock().unwrap().clone();

    let mut positions: HashSet<String> = HashSet::new();
    for held_key in held_snapshot {
        let labels = keycode_labels(held_key);
        for pos in positions_for_labels(&keymap_snapshot, layer_idx, labels) {
            positions.insert(pos);
        }
    }
    positions.into_iter().collect()
}

/// Snapshot of which OS modifier keys are currently held. Surfaced to the
/// frontend so it can swap each key's visible label to its shifted form
/// (etc.) — a "live keymap reminder" that reflects the actual key behavior.
pub fn current_modifiers(app: &AppHandle) -> Modifiers {
    let Some(held_state) = app.try_state::<HeldKeysState>() else {
        return Modifiers::default();
    };
    let held = held_state.0.lock().unwrap();
    Modifiers {
        shift: held.iter().any(|k| matches!(k, Key::ShiftLeft | Key::ShiftRight)),
        ctrl: held.iter().any(|k| matches!(k, Key::ControlLeft | Key::ControlRight)),
        alt: held.iter().any(|k| matches!(k, Key::Alt | Key::AltGr)),
        gui: held.iter().any(|k| matches!(k, Key::MetaLeft | Key::MetaRight)),
    }
}

/// Recompute and re-emit the highlight set + modifier state. Call from
/// anywhere a layer change or held-set change might have invalidated the
/// previous resolution.
pub fn re_emit(app: &AppHandle) {
    let payload = current_positions(app);
    let _ = app.emit("keys-changed", payload);
    let modifiers = current_modifiers(app);
    let _ = app.emit("modifiers-changed", modifiers);
}

pub fn spawn_listener(app: AppHandle) {
    thread::spawn(move || {
        if let Err(err) = listen(move |event| {
            let (key, is_press) = match event.event_type {
                EventType::KeyPress(k) => (k, true),
                EventType::KeyRelease(k) => (k, false),
                _ => return,
            };

            if keycode_labels(key).is_empty() {
                return;
            }

            let Some(held_state) = app.try_state::<HeldKeysState>() else {
                return;
            };
            let changed = {
                let mut set = held_state.0.lock().unwrap();
                if is_press {
                    set.insert(key)
                } else {
                    set.remove(&key)
                }
            };
            if !changed {
                return;
            }

            re_emit(&app);
        }) {
            eprintln!("rdev listener stopped: {err:?}");
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::keymap::Keymap;

    fn bundled_keymap() -> Keymap {
        const JSON: &str = include_str!("../../../keyboards/lily58.json");
        serde_json::from_str(JSON).expect("bundled lily58.json should parse")
    }

    #[test]
    fn num_one_resolves_to_top_row_on_default_layer() {
        let keymap = bundled_keymap();
        let positions = positions_for_labels(&keymap, 0, &["1"]);
        assert_eq!(positions, vec!["L0,1"]);
    }

    #[test]
    fn num_one_resolves_to_numpad_on_num_layer() {
        let keymap = bundled_keymap();
        // _NUM is layer 4 in Symphony: _DEFAULT, _NAV, _FN, _GAME, _NUM, _SYM
        let positions = positions_for_labels(&keymap, 4, &["1"]);
        assert_eq!(positions, vec!["R3,0"]);
    }

    #[test]
    fn escape_label_matches_default_layer_sub_label() {
        let keymap = bundled_keymap();
        let positions = positions_for_labels(&keymap, 0, &["Esc"]);
        assert!(positions.contains(&"L0,0".to_string()));
    }

    #[test]
    fn numpad_asterisk_maps_to_star_label() {
        // KC_KP_ASTERISK from QMK lands as Key::KpMultiply
        let labels = keycode_labels(Key::KpMultiply);
        assert_eq!(labels, &["*"]);
    }

    #[test]
    fn comma_maps_to_comma_only() {
        // No shift-aware inference: Comma always means ","
        let labels = keycode_labels(Key::Comma);
        assert_eq!(labels, &[","]);
    }
}
