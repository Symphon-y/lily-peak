# Lilly Peak

Small always-on-top desktop overlay that shows the active layer of your
QMK split keyboard. Built for the Lily58, but the keyboard renderer is
modular and can be extended to other boards.

- **Stack:** Tauri 2 (Rust backend) + React 19 + Vite + TypeScript + Tailwind 4
- **Layer detection:** QMK Raw HID (firmware-driven, not inferred)
- **Pressed-key tracking:** OS-level via `rdev`, layer-aware against the active keymap
- **Settings:** Persistent JSON config + bundled keymaps in `keyboards/`

## Run

```sh
npm install
npm run tauri dev
```

First Rust build takes a few minutes; subsequent builds are fast.

## Project layout

```
src/             React frontend (overlay + config window)
src-tauri/       Rust backend (HID, hotkey, input, tray, config)
keyboards/       Bundled keymap configs (lily58.json, etc.)
qmk-template/    Snippet + walkthrough for adding Raw HID to your firmware
```

## Firmware

To get layer detection, your QMK keymap needs a small addition. See
[`qmk-template/README.md`](./qmk-template/README.md) — it walks through
the `RAW_ENABLE` rule, the `layer_state_set_user` snippet, and flashing.

## Configuration

User settings live at `<app config dir>/lilly-peak/config.json`:

| OS      | Path                                                   |
| ------- | ------------------------------------------------------ |
| Windows | `%APPDATA%\com.lillypeak.app\config.json`              |
| macOS   | `~/Library/Application Support/com.lillypeak.app/config.json` |
| Linux   | `~/.config/com.lillypeak.app/config.json`              |

Keymaps live next to it under `keymaps/<id>.json`. The bundled default
seeds the user file on first launch; later edits via the config window
land there.

## Cross-platform notes

### Windows (primary target)

Everything works out of the box. Raw HID via `hidapi` needs no extra
permissions. Global hotkey via `tauri-plugin-global-shortcut` is fine.
`rdev` reads global key events without a manifest change.

### macOS

The overlay uses `setVisibleOnAllWorkspaces(true)` so it follows the user
across Spaces and stays visible above fullscreen apps. This is applied
in `src-tauri/src/windows.rs::configure_overlay`.

Two prompts the user will see on first launch:

- **Input Monitoring** (System Settings → Privacy & Security) — required
  by `rdev` for pressed-key tracking. Without it, the listener returns no
  events but doesn't crash.
- **Accessibility** (same screen) — required by global shortcuts on
  modern macOS.

The HID interface needs no permission, but a fresh keyboard plug-in can
take a few seconds for `hidapi` to enumerate it.

### Linux

- **X11:** Works. Global shortcut, HID, and `rdev` all behave like
  Windows. Run as your normal user; HID nodes typically need a udev rule
  for usage page `0xFF60`:

  ```
  # /etc/udev/rules.d/50-qmk.rules
  KERNEL=="hidraw*", ATTRS{idVendor}=="<vid>", MODE="0666"
  ```

- **Wayland:** Limited. The Wayland protocol does not expose global key
  events to ordinary clients without compositor cooperation, so global
  hotkey reliability and pressed-key tracking depend on your compositor
  (KDE Plasma's portal works; Sway/Hyprland need explicit configuration).
  Layer detection via HID still works regardless of session.

  If global hotkeys are flaky on Wayland, falling back to `XDG_SESSION_TYPE=x11`
  is the simplest workaround until the portals stabilize.

## Releases

Cross-platform installers are built and published via GitHub Actions
(`.github/workflows/release.yml`).

To cut a release:

```sh
git tag v0.2.0
git push origin v0.2.0
```

The workflow extracts the version from the tag, syncs it into
`package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`,
builds for Windows and macOS (universal), and uploads a **draft**
release tagged `v0.2.0` with all artifacts attached. Review and click
Publish on the GitHub Releases page when ready.

Linux builds are not currently produced — the source still compiles
fine on Linux locally, but the CI matrix entry is omitted to skip
build-dep maintenance. Add `ubuntu-22.04` back to the matrix in
`.github/workflows/release.yml` when there's a real user.

You can also trigger it manually from the Actions tab via the
`workflow_dispatch` input — useful for republishing without re-tagging.

Builds are currently unsigned; users will see a SmartScreen prompt
(Windows) or Gatekeeper block (macOS) on first run. Code signing and
auto-updates can be layered in later.

## Tests

```sh
cargo test --manifest-path src-tauri/Cargo.toml
```

Covers QMK frame parsing, keymap parsing, layer-aware pressed-key
resolution, and config round-trips.

## Known issues

Tracked in the project task list:

- Some keys not registering in pressed-key tracking (M6.6)
- Some keys registering as combos when they shouldn't (M6.7)
- Live key presses not registering until first hotkey toggle on startup (M5.1)
