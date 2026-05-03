// ─────────────────────────────────────────────────────────────────────────────
// Lilly Peak — QMK Raw HID integration
//
// Drop these snippets into your keymap.c. They send your current layer to the
// Lilly Peak overlay over the standard QMK Raw HID interface (usage page
// 0xFF60), and respond to the host's "request layer state" pings so the
// overlay shows the correct layer the instant it connects.
//
// Requirements:
//   1. In your keymap directory's `rules.mk`, add:    RAW_ENABLE = yes
//   2. Re-flash the firmware after adding these snippets.
//
// Protocol (single-byte message type, then payload, padded to 32 bytes):
//   Host → KB: 0x02         "request layer state"
//   KB   → Host: 0x01 <layer>  "layer is now <layer>"
// ─────────────────────────────────────────────────────────────────────────────

#include "raw_hid.h"

#define LP_MSG_LAYER_CHANGE    0x01
#define LP_MSG_REQUEST_LAYER   0x02
#define LP_HID_BUF_SIZE        32

static void lp_send_layer(uint8_t layer) {
    uint8_t buf[LP_HID_BUF_SIZE] = {0};
    buf[0] = LP_MSG_LAYER_CHANGE;
    buf[1] = layer;
    raw_hid_send(buf, LP_HID_BUF_SIZE);
}

// QMK calls this every time the active layer set changes. We push the new
// highest active layer to the overlay.
layer_state_t layer_state_set_user(layer_state_t state) {
    lp_send_layer(get_highest_layer(state));
    return state;
}

// Called when the host sends a Raw HID packet. The host pings us on connect
// so it can show the right layer immediately, without waiting for the user
// to change layers.
void raw_hid_receive(uint8_t *data, uint8_t length) {
    if (length < 1) return;
    if (data[0] == LP_MSG_REQUEST_LAYER) {
        lp_send_layer(get_highest_layer(layer_state));
    }
}
