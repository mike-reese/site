//! Pure-Rust RFC 8032 Ed25519 signing and strict verification using only `sha2::Sha512`.
//!
//! Compiles identically on native and `wasm32-unknown-unknown` with zero extra crates.
//! Field arithmetic uses 5x51-bit limbs modulo p = 2^255 - 19 and extended twisted Edwards
//! coordinates (X : Y : Z : T) with xy = T/Z.

use sha2::{Digest, Sha512};

/// Field prime p = 2^255 - 19 in little-endian bytes.
const P_BYTES: [u8; 32] = [
    0xed, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
    0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x7f,
];

/// Group order L = 2^252 + 27742317777372353535851937790883648493 in little-endian bytes.
const L_BYTES: [u8; 32] = [
    0xed, 0xd3, 0xf5, 0x5c, 0x1a, 0x63, 0x12, 0x58, 0xd6, 0x9c, 0xf7, 0xa2, 0xde, 0xf9, 0xde, 0x14, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x10,
];

/// Twisted Edwards constant d = -121665/121666 mod p.
const D_BYTES: [u8; 32] = [
    0xa3, 0x78, 0x59, 0x13, 0xca, 0x4d, 0xeb, 0x75, 0xab, 0xd8, 0x41, 0x41, 0x4d, 0x0a, 0x70, 0x00, 0x98, 0xe8, 0x79,
    0x77, 0x79, 0x40, 0xc7, 0x8c, 0x73, 0xfe, 0x6f, 0x2b, 0xee, 0x6c, 0x03, 0x52,
];

/// sqrt(-1) mod p = 2^((p-1)/4) mod p.
const SQRT_M1_BYTES: [u8; 32] = [
    0xb0, 0xa0, 0x0e, 0x4a, 0x27, 0x1b, 0xee, 0xc4, 0x78, 0xe4, 0x2f, 0xad, 0x06, 0x18, 0x43, 0x2f, 0xa7, 0xd7, 0xfb,
    0x3d, 0x99, 0x00, 0x4d, 0x2b, 0x0b, 0xdf, 0xc1, 0x4f, 0x80, 0x24, 0x83, 0x2b,
];

/// Standard basepoint B y-coordinate (4/5 mod p).
const BASE_Y_BYTES: [u8; 32] = [
    0x58, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66,
    0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66, 0x66,
];

const MASK51: u64 = (1u64 << 51) - 1;

#[derive(Clone, Copy, Debug)]
struct Fe([u64; 5]);

impl Fe {
    const ZERO: Self = Self([0, 0, 0, 0, 0]);
    const ONE: Self = Self([1, 0, 0, 0, 0]);

    fn from_bytes_unreduced(b: &[u8; 32]) -> Self {
        let load = |i: usize| -> u64 {
            u64::from_le_bytes([
                b[i],
                b[i + 1],
                b[i + 2],
                b[i + 3],
                b[i + 4],
                b[i + 5],
                b[i + 6],
                b[i + 7],
            ])
        };
        let l0 = load(0) & MASK51;
        let l1 = (load(6) >> 3) & MASK51;
        let l2 = (load(12) >> 6) & MASK51;
        let l3 = (load(19) >> 1) & MASK51;
        let l4 = (load(24) >> 12) & MASK51;
        Self([l0, l1, l2, l3, l4])
    }

    fn reduce(&self) -> Self {
        let mut h = self.0;
        for _ in 0..2 {
            let c0 = h[0] >> 51;
            h[0] &= MASK51;
            h[1] += c0;
            let c1 = h[1] >> 51;
            h[1] &= MASK51;
            h[2] += c1;
            let c2 = h[2] >> 51;
            h[2] &= MASK51;
            h[3] += c2;
            let c3 = h[3] >> 51;
            h[3] &= MASK51;
            h[4] += c3;
            let c4 = h[4] >> 51;
            h[4] &= MASK51;
            h[0] += c4 * 19;
        }
        Self(h)
    }

    fn to_bytes(self) -> [u8; 32] {
        let mut h = self.reduce().0;
        // Canonical reduction: subtract p if h >= p.
        let mut q = (h[0] + 19) >> 51;
        q = (h[1] + q) >> 51;
        q = (h[2] + q) >> 51;
        q = (h[3] + q) >> 51;
        q = (h[4] + q) >> 51;

        h[0] += 19 * q;
        let c0 = h[0] >> 51;
        h[0] &= MASK51;
        h[1] += c0;
        let c1 = h[1] >> 51;
        h[1] &= MASK51;
        h[2] += c1;
        let c2 = h[2] >> 51;
        h[2] &= MASK51;
        h[3] += c2;
        let c3 = h[3] >> 51;
        h[3] &= MASK51;
        h[4] += c3;
        h[4] &= MASK51;

        let mut out = [0u8; 32];
        let mut bits: u128 = 0;
        let mut nbits: u32 = 0;
        let mut idx = 0usize;
        for &limb in &h {
            bits |= (limb as u128) << nbits;
            nbits += 51;
            while nbits >= 8 && idx < 32 {
                out[idx] = (bits & 0xff) as u8;
                bits >>= 8;
                nbits -= 8;
                idx += 1;
            }
        }
        if idx < 32 {
            out[idx] = (bits & 0xff) as u8;
        }
        out
    }

    fn add(self, rhs: Self) -> Self {
        Self([
            self.0[0] + rhs.0[0],
            self.0[1] + rhs.0[1],
            self.0[2] + rhs.0[2],
            self.0[3] + rhs.0[3],
            self.0[4] + rhs.0[4],
        ])
        .reduce()
    }

    fn sub(self, rhs: Self) -> Self {
        let a = self.reduce().0;
        let b = rhs.reduce().0;
        // Add 2*p to avoid underflow.
        let p0 = 2 * ((1u64 << 51) - 19);
        let p1 = 2 * ((1u64 << 51) - 1);
        Self([
            a[0] + p0 - b[0],
            a[1] + p1 - b[1],
            a[2] + p1 - b[2],
            a[3] + p1 - b[3],
            a[4] + p1 - b[4],
        ])
        .reduce()
    }

    fn neg(self) -> Self {
        Self::ZERO.sub(self)
    }

    fn mul(self, rhs: Self) -> Self {
        let a = self.reduce().0;
        let b = rhs.reduce().0;
        let a = [a[0] as u128, a[1] as u128, a[2] as u128, a[3] as u128, a[4] as u128];
        let b = [b[0] as u128, b[1] as u128, b[2] as u128, b[3] as u128, b[4] as u128];
        let b1_19 = b[1] * 19;
        let b2_19 = b[2] * 19;
        let b3_19 = b[3] * 19;
        let b4_19 = b[4] * 19;

        let mut t = [
            a[0] * b[0] + a[1] * b4_19 + a[2] * b3_19 + a[3] * b2_19 + a[4] * b1_19,
            a[0] * b[1] + a[1] * b[0] + a[2] * b4_19 + a[3] * b3_19 + a[4] * b2_19,
            a[0] * b[2] + a[1] * b[1] + a[2] * b[0] + a[3] * b4_19 + a[4] * b3_19,
            a[0] * b[3] + a[1] * b[2] + a[2] * b[1] + a[3] * b[0] + a[4] * b4_19,
            a[0] * b[4] + a[1] * b[3] + a[2] * b[2] + a[3] * b[1] + a[4] * b[0],
        ];
        let mask = MASK51 as u128;
        let c0 = t[0] >> 51;
        t[0] &= mask;
        t[1] += c0;
        let c1 = t[1] >> 51;
        t[1] &= mask;
        t[2] += c1;
        let c2 = t[2] >> 51;
        t[2] &= mask;
        t[3] += c2;
        let c3 = t[3] >> 51;
        t[3] &= mask;
        t[4] += c3;
        let c4 = t[4] >> 51;
        t[4] &= mask;
        t[0] += c4 * 19;
        let c0 = t[0] >> 51;
        t[0] &= mask;
        t[1] += c0;
        Self([t[0] as u64, t[1] as u64, t[2] as u64, t[3] as u64, t[4] as u64]).reduce()
    }

    fn sq(self) -> Self {
        self.mul(self)
    }

    fn pow_bytes(self, exp_le: &[u8; 32]) -> Self {
        let mut res = Self::ONE;
        let mut base = self;
        for &byte in exp_le {
            for bit in 0..8 {
                if (byte >> bit) & 1 == 1 {
                    res = res.mul(base);
                }
                base = base.sq();
            }
        }
        res
    }

    fn invert(self) -> Self {
        // p - 2 = 2^255 - 21
        let mut exp = P_BYTES;
        exp[0] -= 2;
        self.pow_bytes(&exp)
    }

    fn is_zero(self) -> bool {
        self.to_bytes() == [0u8; 32]
    }
}

#[derive(Clone, Copy, Debug)]
struct Point {
    x: Fe,
    y: Fe,
    z: Fe,
    t: Fe,
}

impl Point {
    const IDENTITY: Self = Self {
        x: Fe::ZERO,
        y: Fe::ONE,
        z: Fe::ONE,
        t: Fe::ZERO,
    };

    fn basepoint() -> Self {
        Self::decompress(&BASE_Y_BYTES).expect("standard Ed25519 basepoint is valid")
    }

    fn add(self, rhs: Self) -> Self {
        let d = Fe::from_bytes_unreduced(&D_BYTES);
        let a = self.y.sub(self.x).mul(rhs.y.sub(rhs.x));
        let b = self.y.add(self.x).mul(rhs.y.add(rhs.x));
        let c = self.t.mul(d).mul(rhs.t);
        let c = c.add(c);
        let d_val = self.z.mul(rhs.z);
        let d_val = d_val.add(d_val);
        let e = b.sub(a);
        let f = d_val.sub(c);
        let g = d_val.add(c);
        let h = b.add(a);
        Self {
            x: e.mul(f),
            y: g.mul(h),
            z: f.mul(g),
            t: e.mul(h),
        }
    }

    fn double(self) -> Self {
        let a = self.x.sq();
        let b = self.y.sq();
        let c = self.z.sq();
        let c = c.add(c);
        let h = a.add(b);
        let e = h.sub(self.x.add(self.y).sq());
        let g = a.sub(b);
        let f = c.add(g);
        Self {
            x: e.mul(f),
            y: g.mul(h),
            z: f.mul(g),
            t: e.mul(h),
        }
    }

    fn scalar_mul(self, scalar: &[u8; 32]) -> Self {
        let mut acc = Self::IDENTITY;
        let mut cur = self;
        for &byte in scalar {
            for bit in 0..8 {
                if (byte >> bit) & 1 == 1 {
                    acc = acc.add(cur);
                }
                cur = cur.double();
            }
        }
        acc
    }

    fn compress(self) -> [u8; 32] {
        let z_inv = self.z.invert();
        let x = self.x.mul(z_inv).to_bytes();
        let mut y = self.y.mul(z_inv).to_bytes();
        y[31] |= (x[0] & 1) << 7;
        y
    }

    /// Strict RFC 8032 decompression: rejects non-canonical y >= p and non-canonical -0 x.
    fn decompress(bytes: &[u8; 32]) -> Option<Self> {
        let sign = (bytes[31] >> 7) & 1;
        let mut y_bytes = *bytes;
        y_bytes[31] &= 0x7f;
        if !lt_le_32(&y_bytes, &P_BYTES) {
            return None;
        }
        let y = Fe::from_bytes_unreduced(&y_bytes);
        let d = Fe::from_bytes_unreduced(&D_BYTES);
        let y2 = y.sq();
        let u = y2.sub(Fe::ONE);
        let v = d.mul(y2).add(Fe::ONE);
        let v_inv = v.invert();
        let x2 = u.mul(v_inv);

        // Compute candidate x = x2^((p+3)/8).
        // (p+3)/8 = 2^252 - 2
        let mut exp = [0xffu8; 32];
        exp[0] = 0xfe;
        exp[31] = 0x0f;
        let mut x = x2.pow_bytes(&exp);
        if !x.sq().sub(x2).is_zero() {
            let sqrt_m1 = Fe::from_bytes_unreduced(&SQRT_M1_BYTES);
            x = x.mul(sqrt_m1);
            if !x.sq().sub(x2).is_zero() {
                return None;
            }
        }
        if x.is_zero() && sign == 1 {
            return None;
        }
        if (x.to_bytes()[0] & 1) != sign {
            x = x.neg();
        }
        Some(Self {
            x,
            y,
            z: Fe::ONE,
            t: x.mul(y),
        })
    }

    fn is_small_order(self) -> bool {
        let p8 = self.double().double().double();
        p8.compress() == Self::IDENTITY.compress()
    }
}

/// Strictly less-than comparison on 32-byte little-endian unsigned integers.
fn lt_le_32(a: &[u8; 32], b: &[u8; 32]) -> bool {
    for i in (0..32).rev() {
        if a[i] != b[i] {
            return a[i] < b[i];
        }
    }
    false
}

/// Reduces a 64-byte little-endian integer modulo L using schoolbook bit-shift reduction.
fn reduce_mod_l(input: &[u8; 64]) -> [u8; 32] {
    let mut rem = [0u8; 33]; // 264-bit accumulator
    for byte_idx in (0..64).rev() {
        for bit in (0..8).rev() {
            // rem = (rem << 1) | bit
            let mut carry = (input[byte_idx] >> bit) & 1;
            for r in &mut rem {
                let next = *r >> 7;
                *r = (*r << 1) | carry;
                carry = next;
            }
            // if rem >= L, rem -= L
            if ge_33_32(&rem, &L_BYTES) {
                let mut borrow: u16 = 0;
                for i in 0..32 {
                    let diff = (rem[i] as u16).wrapping_sub(L_BYTES[i] as u16).wrapping_sub(borrow);
                    rem[i] = (diff & 0xff) as u8;
                    borrow = (diff >> 15) & 1;
                }
                rem[32] = rem[32].wrapping_sub(borrow as u8);
            }
        }
    }
    let mut out = [0u8; 32];
    out.copy_from_slice(&rem[..32]);
    out
}

fn ge_33_32(a: &[u8; 33], b: &[u8; 32]) -> bool {
    if a[32] != 0 {
        return true;
    }
    for i in (0..32).rev() {
        if a[i] != b[i] {
            return a[i] > b[i];
        }
    }
    true
}

/// Computes (r + k * s) mod L where r, k, s are 32-byte little-endian scalars.
fn scalar_mul_add_mod_l(k: &[u8; 32], s: &[u8; 32], r: &[u8; 32]) -> [u8; 32] {
    let mut prod = [0u8; 64];
    for i in 0..32 {
        let mut carry: u16 = 0;
        for j in 0..32 {
            let sum = (prod[i + j] as u16) + (k[i] as u16) * (s[j] as u16) + carry;
            prod[i + j] = (sum & 0xff) as u8;
            carry = sum >> 8;
        }
        prod[i + 32] = carry as u8;
    }
    let mut carry: u16 = 0;
    for i in 0..32 {
        let sum = (prod[i] as u16) + (r[i] as u16) + carry;
        prod[i] = (sum & 0xff) as u8;
        carry = sum >> 8;
    }
    let mut idx = 32;
    while carry != 0 && idx < 64 {
        let sum = (prod[idx] as u16) + carry;
        prod[idx] = (sum & 0xff) as u8;
        carry = sum >> 8;
        idx += 1;
    }
    reduce_mod_l(&prod)
}

#[derive(Clone, Debug)]
pub struct SigningKey {
    seed: [u8; 32],
}

#[derive(Clone, Copy, Debug)]
pub struct VerifyingKey {
    bytes: [u8; 32],
    point: Point,
}

#[derive(Clone, Copy, Debug)]
pub struct Signature {
    bytes: [u8; 64],
}

impl SigningKey {
    pub fn from_bytes(seed: &[u8; 32]) -> Self {
        Self { seed: *seed }
    }

    pub fn verifying_key(&self) -> VerifyingKey {
        let h = Sha512::digest(self.seed);
        let mut a = [0u8; 32];
        a.copy_from_slice(&h[..32]);
        a[0] &= 248;
        a[31] &= 63;
        a[31] |= 64;
        let point = Point::basepoint().scalar_mul(&a);
        VerifyingKey {
            bytes: point.compress(),
            point,
        }
    }

    pub fn sign(&self, message: &[u8]) -> Signature {
        let h = Sha512::digest(self.seed);
        let mut a = [0u8; 32];
        a.copy_from_slice(&h[..32]);
        a[0] &= 248;
        a[31] &= 63;
        a[31] |= 64;
        let prefix = &h[32..64];
        let pk_bytes = Point::basepoint().scalar_mul(&a).compress();

        let mut hasher = Sha512::new();
        hasher.update(prefix);
        hasher.update(message);
        let r_hash: [u8; 64] = hasher.finalize().into();
        let r = reduce_mod_l(&r_hash);
        let r_point = Point::basepoint().scalar_mul(&r).compress();

        let mut hasher = Sha512::new();
        hasher.update(r_point);
        hasher.update(pk_bytes);
        hasher.update(message);
        let k_hash: [u8; 64] = hasher.finalize().into();
        let k = reduce_mod_l(&k_hash);

        let s = scalar_mul_add_mod_l(&k, &a, &r);
        let mut sig = [0u8; 64];
        sig[..32].copy_from_slice(&r_point);
        sig[32..].copy_from_slice(&s);
        Signature { bytes: sig }
    }
}

impl VerifyingKey {
    pub fn from_bytes(bytes: &[u8; 32]) -> Result<Self, &'static str> {
        let point = Point::decompress(bytes).ok_or("invalid Ed25519 public key encoding")?;
        Ok(Self { bytes: *bytes, point })
    }

    pub fn to_bytes(&self) -> [u8; 32] {
        self.bytes
    }

    /// Strict RFC 8032 Ed25519 verification (rejects non-canonical R, non-canonical S >= L,
    /// and small-order public keys or R points).
    pub fn verify_strict(&self, message: &[u8], signature: &Signature) -> Result<(), &'static str> {
        if self.point.is_small_order() {
            return Err("public key has small order");
        }
        let mut r_bytes = [0u8; 32];
        r_bytes.copy_from_slice(&signature.bytes[..32]);
        let mut s_bytes = [0u8; 32];
        s_bytes.copy_from_slice(&signature.bytes[32..64]);

        if !lt_le_32(&s_bytes, &L_BYTES) {
            return Err("signature scalar S is not canonical");
        }
        let r_point = Point::decompress(&r_bytes).ok_or("signature point R is invalid")?;
        if r_point.is_small_order() {
            return Err("signature point R has small order");
        }

        let mut hasher = Sha512::new();
        hasher.update(r_bytes);
        hasher.update(self.bytes);
        hasher.update(message);
        let k_hash: [u8; 64] = hasher.finalize().into();
        let k = reduce_mod_l(&k_hash);

        let lhs = Point::basepoint().scalar_mul(&s_bytes);
        let rhs = r_point.add(self.point.scalar_mul(&k));
        if lhs.compress() == rhs.compress() {
            Ok(())
        } else {
            Err("Ed25519 signature verification failed")
        }
    }
}

impl Signature {
    pub fn from_bytes(bytes: &[u8; 64]) -> Self {
        Self { bytes: *bytes }
    }

    pub fn to_bytes(&self) -> [u8; 64] {
        self.bytes
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn decode32(s: &str) -> [u8; 32] {
        hex::decode(s).unwrap().try_into().unwrap()
    }

    #[test]
    fn rfc_8032_test_vectors_1_2_and_3_match_byte_for_byte() {
        // RFC 8032 Section 7.1 TEST 1 (empty message)
        let sk1 = SigningKey::from_bytes(&decode32(
            "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60",
        ));
        let pk1 = sk1.verifying_key();
        assert_eq!(
            hex::encode(pk1.to_bytes()),
            "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a"
        );
        let sig1 = sk1.sign(b"");
        assert_eq!(
            hex::encode(sig1.to_bytes()),
            "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e06522490155\
             5fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b"
        );
        assert!(pk1.verify_strict(b"", &sig1).is_ok());
        assert!(pk1.verify_strict(b"x", &sig1).is_err());

        // RFC 8032 Section 7.1 TEST 2 (1-byte message 0x72)
        let sk2 = SigningKey::from_bytes(&decode32(
            "4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb",
        ));
        let pk2 = sk2.verifying_key();
        assert_eq!(
            hex::encode(pk2.to_bytes()),
            "3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c"
        );
        let sig2 = sk2.sign(&[0x72]);
        assert_eq!(
            hex::encode(sig2.to_bytes()),
            "92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da\
             085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00"
        );
        assert!(pk2.verify_strict(&[0x72], &sig2).is_ok());

        // RFC 8032 Section 7.1 TEST 3 (2-byte message 0xaf82)
        let sk3 = SigningKey::from_bytes(&decode32(
            "c5aa8df43f9f837bedb7442f31dcb7b166d38535076f094b85ce3a2e0b4458f7",
        ));
        let pk3 = sk3.verifying_key();
        assert_eq!(
            hex::encode(pk3.to_bytes()),
            "fc51cd8e6218a1a38da47ed00230f0580816ed13ba3303ac5deb911548908025"
        );
        let sig3 = sk3.sign(&[0xaf, 0x82]);
        assert_eq!(
            hex::encode(sig3.to_bytes()),
            "6291d657deec24024827e69c3abe01a30ce548a284743a445e3680d7db5ac3ac\
             18ff9b538d16f290ae67f760984dc6594a7c15e9716ed28dc027beceea1ec40a"
        );
        assert!(pk3.verify_strict(&[0xaf, 0x82], &sig3).is_ok());
    }
}
