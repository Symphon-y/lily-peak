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
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyDef {
    pub label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sub: Option<String>,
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
            Ok(user) => return Ok(user),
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
    }
}
