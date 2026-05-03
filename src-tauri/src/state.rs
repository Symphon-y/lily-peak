use std::sync::Mutex;

pub struct AppState {
    pub current_layer: Mutex<usize>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            current_layer: Mutex::new(0),
        }
    }
}
