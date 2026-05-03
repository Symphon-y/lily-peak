use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum DismissMode {
    Toggle,
    Timeout,
    Pinned,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum StartupMode {
    Hidden,
    Visible,
    Restore,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum PositionAnchor {
    TopLeft,
    TopCenter,
    TopRight,
    MidLeft,
    Center,
    MidRight,
    BottomLeft,
    BottomCenter,
    BottomRight,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum MonitorChoice {
    Primary,
    Secondary,
    ActiveWindow,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub struct PositionConfig {
    pub anchor: PositionAnchor,
    #[serde(rename = "offsetX")]
    pub offset_x: i32,
    #[serde(rename = "offsetY")]
    pub offset_y: i32,
    pub monitor: MonitorChoice,
    pub scale: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AppConfig {
    pub hotkey: String,
    pub dismiss: DismissMode,
    #[serde(rename = "dismissTimeoutMs")]
    pub dismiss_timeout_ms: u32,
    pub startup: StartupMode,
    pub position: PositionConfig,
    pub keyboard: String,
    #[serde(rename = "clickThrough")]
    pub click_through: bool,
    pub theme: String,
    #[serde(default)]
    pub autostart: bool,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            hotkey: "Ctrl+Alt+K".to_string(),
            dismiss: DismissMode::Toggle,
            dismiss_timeout_ms: 3000,
            startup: StartupMode::Hidden,
            position: PositionConfig {
                anchor: PositionAnchor::BottomRight,
                offset_x: 32,
                offset_y: 32,
                monitor: MonitorChoice::Primary,
                scale: 100,
            },
            keyboard: "lily58".to_string(),
            click_through: false,
            theme: "dark".to_string(),
            autostart: false,
        }
    }
}

fn config_path(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_config_dir().ok()?;
    Some(dir.join("config.json"))
}

pub fn load(app: &AppHandle) -> AppConfig {
    let Some(path) = config_path(app) else {
        return AppConfig::default();
    };
    match fs::read_to_string(&path) {
        Ok(contents) => match serde_json::from_str(&contents) {
            Ok(cfg) => cfg,
            Err(err) => {
                eprintln!("config parse failed at {}: {err}", path.display());
                AppConfig::default()
            }
        },
        Err(_) => {
            let cfg = AppConfig::default();
            let _ = save(app, &cfg);
            cfg
        }
    }
}

pub fn save(app: &AppHandle, cfg: &AppConfig) -> Result<(), String> {
    let path = config_path(app).ok_or_else(|| "no config dir".to_string())?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(cfg).map_err(|e| e.to_string())?;
    fs::write(&path, json).map_err(|e| e.to_string())?;
    Ok(())
}

pub struct ConfigState(pub Mutex<AppConfig>);

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_round_trips() {
        let cfg = AppConfig::default();
        let json = serde_json::to_string(&cfg).unwrap();
        let parsed: AppConfig = serde_json::from_str(&json).unwrap();
        assert_eq!(cfg, parsed);
    }

    #[test]
    fn anchor_serializes_kebab_case() {
        let json = serde_json::to_string(&PositionAnchor::BottomRight).unwrap();
        assert_eq!(json, "\"bottom-right\"");
    }
}
