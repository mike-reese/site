//! Browser WebAssembly module exposing deterministic merge-train bisection and real
//! Ed25519 receipt verification over a zero-dependency C ABI for `/demos/merge-train/`.

use std::alloc::{Layout, alloc as heap_alloc, dealloc as heap_dealloc};
use std::ptr;
use std::slice;

use serde::Deserialize;
use serde_json::json;
use site_core::proof;

/// Allocates `len` bytes with alignment 1 in WASM linear memory.
#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    if len == 0 {
        return ptr::null_mut();
    }
    let Ok(layout) = Layout::from_size_align(len, 1) else {
        return ptr::null_mut();
    };
    // SAFETY: layout has non-zero size and valid alignment 1.
    unsafe { heap_alloc(layout) }
}

/// Frees a buffer previously allocated by `alloc` or returned from a `*_json` export.
///
/// # Safety
/// `ptr` must have been returned by `alloc(len)` (or a `*_json` export with length `len`) and not
/// already freed.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    if let Ok(layout) = Layout::from_size_align(len, 1) {
        // SAFETY: caller upholds ownership and matching `len` with alignment 1.
        unsafe { heap_dealloc(ptr, layout) };
    }
}

fn pack_bytes(bytes: &[u8]) -> u64 {
    let len = bytes.len();
    if len == 0 {
        return 0;
    }
    let out_ptr = alloc(len);
    if out_ptr.is_null() {
        return 0;
    }
    // SAFETY: `out_ptr` is valid for `len` bytes and does not overlap `bytes`.
    unsafe {
        ptr::copy_nonoverlapping(bytes.as_ptr(), out_ptr, len);
    }
    ((out_ptr as u64) << 32) | (len as u64)
}

fn pack_json(value: &impl serde::Serialize) -> u64 {
    let text = serde_json::to_string(value)
        .unwrap_or_else(|e| json!({"error": format!("serialization error: {e}")}).to_string());
    pack_bytes(text.as_bytes())
}

unsafe fn read_input<'a>(ptr: *const u8, len: usize) -> Result<&'a str, String> {
    if len == 0 {
        return Ok("{}");
    }
    if ptr.is_null() {
        return Err("null input pointer".into());
    }
    // SAFETY: caller provides a valid pointer and length in linear memory.
    let bytes = unsafe { slice::from_raw_parts(ptr, len) };
    std::str::from_utf8(bytes).map_err(|e| format!("invalid UTF-8 input: {e}"))
}

#[derive(Deserialize, Default)]
struct MergeTrainInput {
    wave_size: Option<usize>,
    #[serde(default)]
    poison_indices: Vec<usize>,
    speculation_depth: Option<usize>,
}

/// Runs `O(log B)` speculative merge-train bisection on a JSON input object:
/// `{ wave_size?: number, poison_indices?: number[], speculation_depth?: number }`.
/// Returns `((out_ptr as u64) << 32) | (out_len as u64)`.
///
/// # Safety
/// `ptr` must be valid for `len` readable bytes in WASM linear memory.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn run_merge_train_json(ptr: *const u8, len: usize) -> u64 {
    let raw = match unsafe { read_input(ptr, len) } {
        Ok(s) => s,
        Err(err) => return pack_json(&json!({"error": err})),
    };
    let input: MergeTrainInput = match serde_json::from_str(raw) {
        Ok(v) => v,
        Err(err) => return pack_json(&json!({"error": format!("invalid JSON input: {err}")})),
    };
    let wave_size = input.wave_size.unwrap_or(12);
    let speculation_depth = input.speculation_depth.unwrap_or(3);
    match proof::simulate_merge_train(wave_size, &input.poison_indices, speculation_depth) {
        Ok(sim) => pack_json(&sim),
        Err(err) => pack_json(&json!({"error": err})),
    }
}

#[derive(Deserialize, Default)]
struct VerifyReceiptInput {
    public_key_hex: Option<String>,
    signature_hex: Option<String>,
    payload_json: Option<String>,
    tamper_byte_index: Option<usize>,
}

/// Runs real Ed25519 strict signature verification + SHA-256 digesting on a JSON input object:
/// `{ public_key_hex?, signature_hex?, payload_json?, tamper_byte_index? }`.
/// Missing fields default to the built-in signed demo receipt.
/// Returns `((out_ptr as u64) << 32) | (out_len as u64)`.
///
/// # Safety
/// `ptr` must be valid for `len` readable bytes in WASM linear memory.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn verify_receipt_json(ptr: *const u8, len: usize) -> u64 {
    let raw = match unsafe { read_input(ptr, len) } {
        Ok(s) => s,
        Err(err) => return pack_json(&json!({"error": err})),
    };
    let input: VerifyReceiptInput = match serde_json::from_str(raw) {
        Ok(v) => v,
        Err(err) => return pack_json(&json!({"error": format!("invalid JSON input: {err}")})),
    };
    let sample = proof::sample_signed_receipt();
    let pk = input.public_key_hex.as_deref().unwrap_or(&sample.public_key_hex);
    let sig = input.signature_hex.as_deref().unwrap_or(&sample.signature_hex);
    let payload = input.payload_json.as_deref().unwrap_or(&sample.payload_json);
    let result = proof::verify_ci_receipt(pk, sig, payload, input.tamper_byte_index);
    pack_json(&result)
}

/// Returns the deterministic built-in signed Ed25519 demo receipt as JSON.
/// Returns `((out_ptr as u64) << 32) | (out_len as u64)`.
#[unsafe(no_mangle)]
pub extern "C" fn sample_signed_receipt_json() -> u64 {
    pack_json(&proof::sample_signed_receipt())
}
