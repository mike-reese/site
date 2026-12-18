use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

pub const ENDPOINT: &str = "/__lifeos/observe";
pub const PDF: &str = "/static/resume/Mike_Reese_Master_Resume.pdf";
pub const MAX_BYTES: usize = 1024;

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Release {
    pub digest: String,
    pub pages: BTreeSet<String>,
    pub pdf_sha256: String,
}

#[derive(Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
enum Kind {
    PageView,
    ResumeClick,
    ContactClick,
}

#[derive(Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
enum Channel {
    Unattributed,
    Referral,
    Search,
    Social,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Signal {
    consent: bool,
    release: String,
    page: String,
    nonce: String,
    visit: String,
    kind: Kind,
    channel: Channel,
}

#[derive(Debug, Serialize, PartialEq, Eq)]
pub struct Observation {
    pub external_id: String,
    pub occurred_at: String,
    kind: Kind,
    path: String,
    visit_id: String,
    channel: Channel,
    #[serde(skip_serializing_if = "Option::is_none")]
    resume_sha256: Option<String>,
}

fn valid_id(value: &str) -> bool {
    value.len() == 32 && value.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}

fn opaque(namespace: &[u8; 32], kind: &str, value: &str) -> String {
    let hash = Sha256::new()
        .chain_update(namespace)
        .chain_update(kind)
        .chain_update(value)
        .finalize();
    format!("{kind}_{hash:x}")
}

impl Release {
    pub fn observe(&self, input: &[u8], namespace: &[u8; 32], occurred_at: String) -> Option<Observation> {
        if input.len() > MAX_BYTES {
            return None;
        }
        let signal: Signal = serde_json::from_slice(input).ok()?;
        if !signal.consent
            || signal.release != self.digest
            || !self.pages.contains(&signal.page)
            || !valid_id(&signal.nonce)
            || !valid_id(&signal.visit)
        {
            return None;
        }
        Some(Observation {
            external_id: opaque(namespace, "evt", &signal.nonce),
            occurred_at,
            resume_sha256: (signal.kind == Kind::ResumeClick).then(|| self.pdf_sha256.clone()),
            kind: signal.kind,
            path: signal.page,
            visit_id: opaque(namespace, "visit", &signal.visit),
            channel: signal.channel,
        })
    }
}
