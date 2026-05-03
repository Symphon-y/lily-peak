/// Message-type bytes used in our Raw HID protocol with the keyboard firmware.
/// Reserve other type bytes for future messages (modifier state, RGB, etc.).
const MSG_LAYER_CHANGE: u8 = 0x01;
const MSG_REQUEST_LAYER: u8 = 0x02;

pub const HID_BUF_SIZE: usize = 32;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Frame {
    LayerChange(u8),
}

pub fn parse_frame(buf: &[u8]) -> Option<Frame> {
    match *buf.first()? {
        MSG_LAYER_CHANGE => Some(Frame::LayerChange(*buf.get(1)?)),
        _ => None,
    }
}

/// Build a "please send your current layer state" packet. The first byte is
/// the report ID required by Windows HID writes (most QMK firmwares use 0).
pub fn request_layer_packet() -> [u8; HID_BUF_SIZE + 1] {
    let mut buf = [0u8; HID_BUF_SIZE + 1];
    buf[1] = MSG_REQUEST_LAYER;
    buf
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_layer_change() {
        let mut buf = [0u8; 32];
        buf[0] = 0x01;
        buf[1] = 3;
        assert_eq!(parse_frame(&buf), Some(Frame::LayerChange(3)));
    }

    #[test]
    fn ignores_unknown_message_type() {
        let mut buf = [0u8; 32];
        buf[0] = 0xAB;
        assert_eq!(parse_frame(&buf), None);
    }

    #[test]
    fn handles_empty_buffer() {
        assert_eq!(parse_frame(&[]), None);
    }
}
