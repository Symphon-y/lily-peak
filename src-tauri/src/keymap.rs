use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum KeyType {
    Alpha,
    Mod,
    Fn,
    Thumb,
    Sym,
    Num,
    Rotary,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyDef {
    pub label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sub: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub shifted: Option<String>,
    #[serde(rename = "shiftedSub", skip_serializing_if = "Option::is_none")]
    pub shifted_sub: Option<String>,
    #[serde(rename = "type", skip_serializing_if = "Option::is_none")]
    pub key_type: Option<KeyType>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tip: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Layer {
    pub index: usize,
    pub name: String,
    pub keys: HashMap<String, KeyDef>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Keymap {
    pub id: String,
    pub name: String,
    pub layout: String,
    pub layers: Vec<Layer>,
}

const LILY58_BUNDLED: &str = include_str!("../../keyboards/lily58.json");

pub struct KeymapState(pub Mutex<Keymap>);

fn keymap_path(app: &AppHandle, id: &str) -> Option<PathBuf> {
    let dir = app.path().app_config_dir().ok()?.join("keymaps");
    Some(dir.join(format!("{id}.json")))
}

pub fn load_lily58_with_user_override(app: &AppHandle) -> anyhow::Result<Keymap> {
    let bundled: Keymap = serde_json::from_str(LILY58_BUNDLED)?;
    let Some(path) = keymap_path(app, &bundled.id) else {
        return Ok(bundled);
    };

    if let Ok(contents) = fs::read_to_string(&path) {
        match serde_json::from_str::<Keymap>(&contents) {
            Ok(mut user) => {
                merge_bundled_into_user(&bundled, &mut user);
                return Ok(user);
            }
            Err(err) => {
                eprintln!("user keymap parse failed at {}: {err}", path.display());
            }
        }
    }

    // Seed the user file with the bundled default so future edits land there.
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let _ = fs::write(&path, LILY58_BUNDLED);
    Ok(bundled)
}

/// Bring the user's keymap forward to the current bundled schema:
///
///   1. Add layers/positions present in the bundle but missing from the user
///      file (e.g. new physical key positions).
///   2. Within an existing position, fill in *unset optional fields* from the
///      bundle (e.g. a newly-introduced `shifted` variant). Never overwrites
///      a field the user has explicitly set — `label` stays whatever they
///      typed, and any `Some(_)` optional remains theirs.
///
/// This is what lets the schema grow (shifted forms, sub-labels, tooltips)
/// without forcing users to delete their cached keymap to pick up new data.
fn merge_bundled_into_user(bundled: &Keymap, user: &mut Keymap) {
    for bundled_layer in &bundled.layers {
        match user
            .layers
            .iter_mut()
            .find(|l| l.index == bundled_layer.index)
        {
            Some(user_layer) => {
                for (pos, bundled_def) in &bundled_layer.keys {
                    user_layer
                        .keys
                        .entry(pos.clone())
                        .and_modify(|user_def| fill_missing_optionals(user_def, bundled_def))
                        .or_insert_with(|| bundled_def.clone());
                }
            }
            None => {
                user.layers.push(bundled_layer.clone());
            }
        }
    }
}

fn fill_missing_optionals(target: &mut KeyDef, source: &KeyDef) {
    if target.sub.is_none() {
        target.sub = source.sub.clone();
    }
    if target.shifted.is_none() {
        target.shifted = source.shifted.clone();
    }
    if target.shifted_sub.is_none() {
        target.shifted_sub = source.shifted_sub.clone();
    }
    if target.tip.is_none() {
        target.tip = source.tip.clone();
    }
    if target.key_type.is_none() {
        target.key_type = source.key_type.clone();
    }
    // `label` is required and intentionally not auto-filled: if the user
    // renamed a key, that's their override — we don't replace it.
}

pub fn save(app: &AppHandle, keymap: &Keymap) -> Result<(), String> {
    let path = keymap_path(app, &keymap.id).ok_or_else(|| "no config dir".to_string())?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(keymap).map_err(|e| e.to_string())?;
    fs::write(&path, json).map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse_bundled() -> Keymap {
        serde_json::from_str(LILY58_BUNDLED).expect("bundled lily58.json should parse")
    }

    #[test]
    fn lily58_parses() {
        let keymap = parse_bundled();
        assert_eq!(keymap.id, "lily58");
        assert_eq!(keymap.layers.len(), 6);
        let names: Vec<&str> = keymap.layers.iter().map(|l| l.name.as_str()).collect();
        assert_eq!(names, ["DEFAULT", "NAV", "FN", "GAME", "NUM", "SYM"]);
        assert!(keymap.layers[0].keys.contains_key("L0,0"));
        // Inner-row-3 keys should be present on every layer.
        for layer in &keymap.layers {
            assert!(layer.keys.contains_key("LI"), "layer {} missing LI", layer.name);
            assert!(layer.keys.contains_key("RI"), "layer {} missing RI", layer.name);
        }
    }

    #[test]
    fn merge_adds_missing_positions_to_user_layer() {
        let bundled = parse_bundled();
        let mut stale_user = bundled.clone();
        // Simulate an older user file: LI/RI didn't exist yet.
        for layer in &mut stale_user.layers {
            layer.keys.remove("LI");
            layer.keys.remove("RI");
        }
        merge_bundled_into_user(&bundled, &mut stale_user);
        for layer in &stale_user.layers {
            assert!(layer.keys.contains_key("LI"));
            assert!(layer.keys.contains_key("RI"));
        }
    }

    #[test]
    fn merge_preserves_user_overrides() {
        let bundled = parse_bundled();
        let mut user = bundled.clone();
        user.layers[0].keys.insert(
            "L0,1".to_string(),
            KeyDef {
                label: "CUSTOM".to_string(),
                sub: None,
                shifted: None,
                shifted_sub: None,
                key_type: None,
                tip: None,
            },
        );
        merge_bundled_into_user(&bundled, &mut user);
        // User's renamed label stays.
        assert_eq!(user.layers[0].keys["L0,1"].label, "CUSTOM");
        // But missing optional fields (shifted) get filled from the bundle.
        assert_eq!(user.layers[0].keys["L0,1"].shifted.as_deref(), Some("!"));
    }

    #[test]
    fn merge_fills_missing_shifted_in_existing_position() {
        let bundled = parse_bundled();
        // Simulate a stale user file: L0,1 exists but predates `shifted`.
        let mut stale_user = bundled.clone();
        for layer in &mut stale_user.layers {
            for def in layer.keys.values_mut() {
                def.shifted = None;
                def.shifted_sub = None;
            }
        }
        merge_bundled_into_user(&bundled, &mut stale_user);
        // After merge, the shifted variants from the bundle should be visible.
        assert_eq!(
            stale_user.layers[0].keys["L0,1"].shifted.as_deref(),
            Some("!")
        );
    }
}
