# QMK firmware integration

Lilly Peak shows your current keyboard layer by listening on the standard QMK
Raw HID interface. Your firmware needs two small additions to broadcast layer
changes — once that's done, the overlay tracks layers in real time without
guessing from key events.

This applies to any QMK board, not just the Lily58.

## What you'll edit

Inside your QMK keymap directory (e.g. `qmk_firmware/keyboards/lily58/keymaps/<your-keymap>/`):

- `rules.mk` — add one line to enable Raw HID
- `keymap.c` — paste in the snippet below

## Step 1 — enable Raw HID

In your keymap's `rules.mk`:

```make
RAW_ENABLE = yes
```

If `rules.mk` doesn't exist in your keymap directory, create it with just that
line. Re-flash after this change so the new HID interface is registered with
your OS.

## Step 2 — add the layer-state snippet

Paste the contents of [`keymap-snippet.c`](./keymap-snippet.c) at the bottom
of your `keymap.c`. If you already have a `layer_state_set_user` or
`raw_hid_receive` defined, merge the bodies — don't end up with two copies.

The snippet:

- Pushes the new layer to the host every time the active layer changes
- Responds to a `0x02` request from the host so the overlay can ask for the
  current layer immediately on connect

## Step 3 — flash and verify

After flashing, the OS should expose a new HID interface on usage page
`0xFF60`. Lilly Peak scans for that interface on launch and connects
automatically — no VID/PID configuration needed.

You'll know it worked when:

- The status dot in the overlay's footer pulses accent green (was dim before)
- Pressing your layer keys updates the layer indicator in the overlay header

## Troubleshooting

**Overlay status dot stays dim after flashing:**

- Confirm `RAW_ENABLE = yes` is in your keymap's `rules.mk`, not a different
  file higher up the tree.
- On Linux, the user running Lilly Peak needs read access to the HID node.
  Add a udev rule for usage page `0xFF60` if needed.
- Unplug and replug the keyboard — Windows occasionally caches the descriptor.

**`raw_hid_send` is undefined at compile time:**

- You need the `#include "raw_hid.h"` from the snippet at the top of your
  `keymap.c`.

**Layer indicator updates only on the second press:**

- Likely benign — the overlay requests the current layer on connect, but if
  the request was missed, the next layer change will sync state.

## Protocol reference

If you want to extend the integration (modifier state, RGB indication, etc.),
the wire format is just `[message_type, ...payload, 0...]` padded to 32 bytes:

| Direction    | Type | Payload     | Meaning                                  |
| ------------ | ---- | ----------- | ---------------------------------------- |
| KB → Host    | 0x01 | `<layer>`   | Highest active layer is now `<layer>`    |
| Host → KB    | 0x02 | _(none)_    | Please send your current layer state     |

Reserve future type bytes (`0x03+`) for new messages. The Lilly Peak side
ignores any frame whose type byte it doesn't recognize, so older firmware
remains forward-compatible with newer hosts.
