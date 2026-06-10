//! Customer-managed encryption for backups (BYOK).
//!
//! When `LL_BACKUP_KEY` (a 64-char hex / 32-byte key) is configured, backup tarballs are
//! sealed with AES-256-GCM before they ever hit disk or object storage — so a leaked bucket
//! (or the cloud provider itself) can't read them without the operator's key. This is
//! defense beyond S3 SSE: the key lives with you, not the storage layer.
//!
//! On-disk format: `[12-byte random nonce][AES-256-GCM ciphertext+tag]`.

use aes_gcm::aead::{Aead, KeyInit};
use aes_gcm::{Aes256Gcm, Nonce};

/// Parse a 64-char hex string into a 32-byte key.
pub fn parse_key(hex: &str) -> Option<[u8; 32]> {
    let hex = hex.trim();
    if hex.len() != 64 {
        return None;
    }
    let mut key = [0u8; 32];
    for (i, b) in key.iter_mut().enumerate() {
        *b = u8::from_str_radix(&hex[i * 2..i * 2 + 2], 16).ok()?;
    }
    Some(key)
}

/// Seal `plaintext` with AES-256-GCM under a fresh random nonce.
pub fn encrypt(key: &[u8; 32], plaintext: &[u8]) -> Result<Vec<u8>, String> {
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| "bad key".to_string())?;
    let mut nonce_bytes = [0u8; 12];
    fill_random(&mut nonce_bytes).map_err(|e| e.to_string())?;
    let nonce = Nonce::from_slice(&nonce_bytes);
    let ct = cipher.encrypt(nonce, plaintext).map_err(|_| "encrypt failed".to_string())?;
    let mut out = Vec::with_capacity(12 + ct.len());
    out.extend_from_slice(&nonce_bytes);
    out.extend_from_slice(&ct);
    Ok(out)
}

/// Open a `[nonce][ciphertext]` blob produced by [`encrypt`].
pub fn decrypt(key: &[u8; 32], data: &[u8]) -> Result<Vec<u8>, String> {
    if data.len() < 12 {
        return Err("ciphertext too short".to_string());
    }
    let (nonce_bytes, ct) = data.split_at(12);
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| "bad key".to_string())?;
    cipher
        .decrypt(Nonce::from_slice(nonce_bytes), ct)
        .map_err(|_| "decrypt failed (wrong key or corrupt backup)".to_string())
}

/// Fill `buf` with bytes from the OS CSPRNG.
fn fill_random(buf: &mut [u8]) -> std::io::Result<()> {
    use std::io::Read;
    std::fs::File::open("/dev/urandom")?.read_exact(buf)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trip_and_wrong_key_fails() {
        let key = [1u8; 32];
        let pt = b"hello secret backup bytes";
        let ct = encrypt(&key, pt).unwrap();
        assert_ne!(&ct[12..], &pt[..], "ciphertext must differ from plaintext");
        assert_eq!(decrypt(&key, &ct).unwrap(), pt, "correct key round-trips");
        assert!(decrypt(&[2u8; 32], &ct).is_err(), "wrong key must fail (GCM auth)");
        assert!(decrypt(&key, &ct[..10]).is_err(), "truncated ciphertext must fail");
    }

    #[test]
    fn parse_key_validates_hex() {
        assert!(parse_key("00").is_none(), "wrong length rejected");
        assert!(parse_key(&"zz".repeat(32)).is_none(), "non-hex rejected");
        assert_eq!(parse_key(&"ab".repeat(32)).unwrap()[0], 0xab);
    }
}
