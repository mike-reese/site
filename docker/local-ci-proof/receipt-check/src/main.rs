use std::env;
use std::process::ExitCode;

use ed25519_dalek::{Signature, Signer, SigningKey, VerifyingKey};
use serde_json::json;
use sha2::{Digest, Sha256};

const DEMO_SIGNING_KEY_SEED: [u8; 32] = [
    0x4d, 0x69, 0x6b, 0x65, 0x52, 0x65, 0x65, 0x73, 0x65, 0x2d, 0x4c, 0x6f, 0x63, 0x61, 0x6c, 0x43,
    0x49, 0x2d, 0x44, 0x65, 0x6d, 0x6f, 0x2d, 0x45, 0x64, 0x32, 0x35, 0x35, 0x31, 0x39, 0x2d, 0x31,
];

const SAMPLE_RECEIPT_PAYLOAD: &str = r#"{"repo":"mikereese.dev","commit":"a7f4c2e9d1b803f6c4a2e9b1d705c83a2f1e4d6c","gate_mode":"smart","policy_sha256":"9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08","tla_invariants":"11/11","mutations_caught":"17/17","verdict":"passed","signer":"local-ci-demo-root","demo_key":true}"#;

fn sha256_hex(bytes: &[u8]) -> String {
    hex::encode(Sha256::digest(bytes))
}

fn sample_receipt() -> (String, String, String, String) {
    let signing_key = SigningKey::from_bytes(&DEMO_SIGNING_KEY_SEED);
    let pk_hex = hex::encode(signing_key.verifying_key().to_bytes());
    let sig_hex = hex::encode(signing_key.sign(SAMPLE_RECEIPT_PAYLOAD.as_bytes()).to_bytes());
    let sha_hex = sha256_hex(SAMPLE_RECEIPT_PAYLOAD.as_bytes());
    (pk_hex, sig_hex, sha_hex, SAMPLE_RECEIPT_PAYLOAD.to_string())
}

fn verify(pk_hex: &str, sig_hex: &str, payload: &str, tamper_byte: Option<usize>) -> (bool, serde_json::Value) {
    let orig_bytes = payload.as_bytes();
    let orig_sha = sha256_hex(orig_bytes);
    let mut bytes = orig_bytes.to_vec();
    let tampered = if let Some(idx) = tamper_byte {
        if !bytes.is_empty() {
            let pos = idx % bytes.len();
            bytes[pos] ^= 0x01;
        }
        true
    } else {
        false
    };
    let payload_sha = sha256_hex(&bytes);

    let pk_arr: [u8; 32] = match hex::decode(pk_hex.trim()).ok().and_then(|b| b.try_into().ok()) {
        Some(a) => a,
        None => {
            return (
                false,
                json!({"valid": false, "verdict": "REJECTED", "reason": "invalid public_key_hex"}),
            );
        }
    };
    let Ok(vk) = VerifyingKey::from_bytes(&pk_arr) else {
        return (
            false,
            json!({"valid": false, "verdict": "REJECTED", "reason": "invalid Ed25519 verifying key"}),
        );
    };
    let sig_arr: [u8; 64] = match hex::decode(sig_hex.trim()).ok().and_then(|b| b.try_into().ok()) {
        Some(a) => a,
        None => {
            return (
                false,
                json!({"valid": false, "verdict": "REJECTED", "reason": "invalid signature_hex"}),
            );
        }
    };
    let sig = Signature::from_bytes(&sig_arr);

    match vk.verify_strict(&bytes, &sig) {
        Ok(()) => (
            true,
            json!({
                "valid": true,
                "verdict": "VERIFIED",
                "algorithm": "Ed25519",
                "demo_key": true,
                "tampered": tampered,
                "payload_sha256": payload_sha,
            }),
        ),
        Err(_) => (
            false,
            json!({
                "valid": false,
                "verdict": "REJECTED",
                "algorithm": "Ed25519",
                "demo_key": true,
                "tampered": tampered,
                "original_payload_sha256": orig_sha,
                "payload_sha256": payload_sha,
                "reason": "Ed25519 verify_strict rejected signature",
            }),
        ),
    }
}

fn main() -> ExitCode {
    let args: Vec<String> = env::args().skip(1).collect();
    let flag = |name: &str| -> Option<String> {
        args.iter()
            .position(|a| a == name)
            .and_then(|i| args.get(i + 1))
            .cloned()
    };

    match args.first().map(String::as_str).unwrap_or("verify") {
        "emit" => {
            let (pk, sig, sha, payload) = sample_receipt();
            println!(
                "{}",
                serde_json::to_string_pretty(&json!({
                    "algorithm": "Ed25519",
                    "demo_key": true,
                    "public_key_hex": pk,
                    "signature_hex": sig,
                    "payload_sha256": sha,
                    "payload_json": payload,
                }))
                .unwrap()
            );
            ExitCode::SUCCESS
        }
        "verify" => {
            let (def_pk, def_sig, _, def_payload) = sample_receipt();
            let pk = flag("--public-key").unwrap_or(def_pk);
            let sig = flag("--signature").unwrap_or(def_sig);
            let payload = flag("--payload").unwrap_or(def_payload);
            let tamper = flag("--tamper-byte").and_then(|v| v.parse::<usize>().ok());
            let (ok, report) = verify(&pk, &sig, &payload, tamper);
            println!("{}", serde_json::to_string(&report).unwrap());
            if ok {
                ExitCode::SUCCESS
            } else {
                ExitCode::FAILURE
            }
        }
        other => {
            eprintln!("usage: receipt-check [emit | verify [--public-key HEX] [--signature HEX] [--payload JSON] [--tamper-byte N]] (unknown: {other})");
            ExitCode::from(2)
        }
    }
}
