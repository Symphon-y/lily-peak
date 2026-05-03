pub mod qmk;

use std::thread;
use std::time::Duration;

use hidapi::{HidApi, HidDevice};
use tauri::{AppHandle, Emitter, Manager};

use crate::input::pressed;
use crate::state::AppState;

/// QMK Raw HID interface identifiers.
const RAW_HID_USAGE_PAGE: u16 = 0xFF60;
const RAW_HID_USAGE: u16 = 0x0061;

const READ_TIMEOUT_MS: i32 = 500;
const RESCAN_INTERVAL: Duration = Duration::from_secs(2);

pub fn spawn_listener(app: AppHandle) {
    thread::spawn(move || {
        let api = match HidApi::new() {
            Ok(api) => api,
            Err(err) => {
                eprintln!("hidapi init failed: {err}");
                let _ = app.emit("device-connected", false);
                return;
            }
        };

        let mut device: Option<HidDevice> = None;

        loop {
            if device.is_none() {
                device = open_qmk_raw_hid(&api);
                let _ = app.emit("device-connected", device.is_some());
                if let Some(dev) = device.as_ref() {
                    // Ask the firmware for its current layer so the overlay
                    // doesn't have to wait for the user to switch layers.
                    let _ = dev.write(&qmk::request_layer_packet());
                } else {
                    thread::sleep(RESCAN_INTERVAL);
                    continue;
                }
            }

            let dev = device.as_ref().expect("device set above");
            let mut buf = [0u8; 32];
            match dev.read_timeout(&mut buf, READ_TIMEOUT_MS) {
                Ok(0) => continue, // timeout, no data
                Ok(_) => {
                    if let Some(frame) = qmk::parse_frame(&buf) {
                        handle_frame(&app, frame);
                    }
                }
                Err(err) => {
                    eprintln!("hid read error, dropping device: {err}");
                    device = None;
                    let _ = app.emit("device-connected", false);
                }
            }
        }
    });
}

fn open_qmk_raw_hid(api: &HidApi) -> Option<HidDevice> {
    let info = api
        .device_list()
        .find(|d| d.usage_page() == RAW_HID_USAGE_PAGE && d.usage() == RAW_HID_USAGE)?;
    info.open_device(api).ok()
}

fn handle_frame(app: &AppHandle, frame: qmk::Frame) {
    match frame {
        qmk::Frame::LayerChange(layer) => {
            if let Some(state) = app.try_state::<AppState>() {
                *state.current_layer.lock().unwrap() = layer as usize;
            }
            let _ = app.emit("layer-changed", layer as usize);
            // Held keys may map to different positions on the new layer.
            pressed::re_emit(app);
        }
    }
}
