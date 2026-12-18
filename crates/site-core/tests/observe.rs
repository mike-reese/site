use serde_json::{Value, json};
use site_core::observe::{MAX_BYTES, Release};

const NOW: &str = "2026-01-01T00:00:00Z";

fn release() -> Release {
    Release {
        digest: "01".repeat(32),
        pages: ["/".into(), "/tracks/agents/".into()].into(),
        pdf_sha256: "02".repeat(32),
    }
}

fn signal() -> Value {
    json!({
        "consent": true, "release": "01".repeat(32), "page": "/tracks/agents/",
        "nonce": "ad".repeat(16), "visit": "be".repeat(16), "kind": "page_view", "channel": "referral"
    })
}

#[test]
fn only_opaque_ids_and_canonical_fields_leave_the_collector() {
    let release = release();
    for (kind, channel) in [
        ("page_view", "referral"),
        ("resume_click", "search"),
        ("contact_click", "social"),
        ("page_view", "unattributed"),
    ] {
        let mut input = signal();
        input["kind"] = json!(kind);
        input["channel"] = json!(channel);
        let body = input.to_string();
        let event = release.observe(body.as_bytes(), &[9; 32], NOW.into()).unwrap();
        let mut expected = json!({
            "external_id": "evt_887d1c5e51fbc6bf15ff41120fe124ac706d44f20f4ee85f6dc635a7fa37fc50",
            "occurred_at": NOW,
            "kind": kind,
            "path": "/tracks/agents/",
            "visit_id": "visit_071fa6e8a17f1b73b31402b33f449b39b4e88f2fbdb5ca3c687e04828d4e052c",
            "channel": channel
        });
        if kind == "resume_click" {
            expected["resume_sha256"] = json!("02".repeat(32));
        }
        assert_eq!(serde_json::to_value(event).unwrap(), expected);
        let other = release.observe(body.as_bytes(), &[8; 32], NOW.into()).unwrap();
        let other = serde_json::to_value(other).unwrap();
        assert_ne!(other["external_id"], expected["external_id"]);
        assert_ne!(other["visit_id"], expected["visit_id"]);
    }
}

#[test]
fn rejects_missing_fields_stale_releases_bad_ids_and_client_supplied_metadata() {
    let release = release();
    let accepted = |body: &[u8]| release.observe(body, &[9; 32], NOW.into()).is_some();
    let valid = signal();
    for key in valid.as_object().unwrap().keys() {
        let mut input = valid.clone();
        input.as_object_mut().unwrap().remove(key);
        assert!(!accepted(input.to_string().as_bytes()), "missing {key}");
    }
    for (key, value) in [
        ("consent", json!(false)),
        ("consent", json!("true")),
        ("release", json!("03".repeat(32))),
        ("page", json!("/private/")),
        ("page", json!("/?email=private")),
        ("page", json!("/tracks/agents/#one")),
        ("nonce", json!("A".repeat(32))),
        ("nonce", json!("f".repeat(31))),
        ("visit", json!("0".repeat(33))),
        ("visit", json!("g".repeat(32))),
        ("visit", json!("FF".repeat(16))),
        ("channel", json!("https://example.com")),
        ("kind", json!("resume_download")),
        ("resume_sha256", json!("02".repeat(32))),
        ("occurred_at", json!(NOW)),
        ("email", json!("private@example.com")),
    ] {
        let mut input = valid.clone();
        input[key] = value;
        assert!(!accepted(input.to_string().as_bytes()), "{key}");
    }
    assert!(!accepted(b"not JSON"));
    let mut body = valid.to_string().into_bytes();
    body.resize(MAX_BYTES, b' ');
    assert!(accepted(&body));
    body.push(b' ');
    assert!(!accepted(&body));
}
