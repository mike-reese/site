use std::collections::BTreeMap;

use futures_executor::block_on;
use futures_util::stream;
use rusqlite::{Connection, OptionalExtension};
use serde_json::{Value, json};
use site_core::observe::{ENDPOINT, MAX_BYTES, Release};
use worker::{Method, Url};

use super::{record, rejection};

#[test]
fn accepts_only_same_origin_json_posts_on_the_two_site_hosts() {
    for host in ["mikereese.dev", "www.mikereese.dev"] {
        let origin = format!("https://{host}");
        let url = Url::parse(&format!("{origin}{ENDPOINT}")).unwrap();
        let headers = BTreeMap::from([
            ("Host", host),
            ("Origin", origin.as_str()),
            ("Sec-Fetch-Site", "same-origin"),
            ("X-LifeOS-Site", "1"),
            ("Content-Type", "application/json"),
        ]);
        let check = |method, url: &Url, headers: &BTreeMap<&str, &str>| {
            rejection(method, url, |key| Ok(headers.get(key).map(|s| s.to_string()))).unwrap()
        };
        assert_eq!(check(Method::Post, &url, &headers), None);
        for key in headers.keys() {
            let mut missing = headers.clone();
            missing.remove(key);
            assert_eq!(check(Method::Post, &url, &missing), Some(403), "{key}");
        }
        for (key, value, status) in [
            ("Host", "elsewhere.example", 403),
            ("Origin", "https://elsewhere.example", 403),
            ("Sec-Fetch-Site", "same-site", 403),
            ("X-LifeOS-Site", "0", 403),
            ("Content-Type", "text/plain", 403),
            ("Authorization", "Bearer x", 403),
            ("Cookie", "id=x", 403),
            ("Content-Length", "1025", 413),
        ] {
            let mut changed = headers.clone();
            changed.insert(key, value);
            assert_eq!(check(Method::Post, &url, &changed), Some(status), "{key}");
        }
        assert_eq!(check(Method::Options, &url, &headers), Some(405));
        assert_eq!(check(Method::Get, &url, &headers), Some(405));
        let query = url.join("?extra=1").unwrap();
        assert_eq!(check(Method::Post, &query, &headers), Some(403));
        for origin in [
            "https://other.example",
            "http://mikereese.dev",
            "https://mikereese.dev:1234",
        ] {
            let mut changed = headers.clone();
            let target = Url::parse(&format!("{origin}{ENDPOINT}")).unwrap();
            changed.insert("Origin", origin);
            changed.insert("Host", target.host_str().unwrap());
            assert_eq!(check(Method::Post, &target, &changed), Some(403));
        }
    }
}

fn database() -> Connection {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(include_str!("../../../../migrations/0003_site_observations.sql"))
        .unwrap();
    db
}

fn release() -> Release {
    Release {
        digest: "01".repeat(32),
        pages: ["/".into(), "/agents/".into()].into(),
        pdf_sha256: "02".repeat(32),
    }
}

fn signal() -> Value {
    json!({
        "consent": true, "release": "01".repeat(32), "page": "/",
        "nonce": "ad".repeat(16), "visit": "be".repeat(16), "kind": "page_view", "channel": "search"
    })
}

fn send(db: &Connection, release: &Release, input: &[u8], time: &str) -> u16 {
    let chunks = stream::iter(input.chunks(256).map(|chunk| Ok(chunk.to_vec())));
    block_on(record(chunks, release, &[9; 32], time.into(), async |sql, row| {
        Ok(db.query_row(sql, [row], |row| row.get(0)).optional().unwrap())
    }))
    .unwrap()
}

const FIRST: &str = "2026-01-01T00:00:00Z";
const LATER: &str = "2026-01-02T00:00:00Z";

#[test]
fn retries_retain_the_first_receipt_and_conflicts_leave_it_intact() {
    let db = database();
    let release = release();
    let valid = signal();
    assert_eq!(send(&db, &release, valid.to_string().as_bytes(), FIRST), 204);
    assert_eq!(
        send(&db, &release, &serde_json::to_vec_pretty(&valid).unwrap(), LATER),
        204
    );
    for (key, change) in [
        ("kind", json!("contact_click")),
        ("page", json!("/agents/")),
        ("visit", json!("cd".repeat(16))),
        ("channel", json!("social")),
    ] {
        let mut changed = valid.clone();
        changed[key] = change;
        assert_eq!(send(&db, &release, changed.to_string().as_bytes(), LATER), 409, "{key}");
    }
    let mut rows = db.prepare("SELECT * FROM site_observations").unwrap();
    let mut result = rows.query([]).unwrap();
    let row = result.next().unwrap().unwrap();
    assert_eq!(row.get::<_, String>("occurred_at").unwrap(), FIRST);
    assert_eq!(row.get::<_, String>("kind").unwrap(), "page_view");
    assert_eq!(row.get::<_, String>("path").unwrap(), "/");
    assert_eq!(row.get::<_, String>("channel").unwrap(), "search");
    assert_eq!(row.get::<_, Option<String>>("resume_sha256").unwrap(), None);
    assert!(result.next().unwrap().is_none());
}

#[test]
fn a_changed_pdf_is_a_conflict_even_when_the_signal_is_otherwise_identical() {
    let db = database();
    let mut site = release();
    let mut input = signal();
    input["kind"] = json!("resume_click");
    let body = input.to_string();
    assert_eq!(send(&db, &site, body.as_bytes(), FIRST), 204);
    assert_eq!(send(&db, &site, body.as_bytes(), LATER), 204);
    site.pdf_sha256 = "03".repeat(32);
    site.digest = "04".repeat(32);
    assert_eq!(send(&db, &site, body.as_bytes(), LATER), 400);
    input["release"] = json!(site.digest);
    assert_eq!(send(&db, &site, input.to_string().as_bytes(), LATER), 409);
    let row: (String, String) = db
        .query_row("SELECT occurred_at, resume_sha256 FROM site_observations", [], |row| {
            Ok((row.get(0)?, row.get(1)?))
        })
        .unwrap();
    assert_eq!(row, (FIRST.into(), "02".repeat(32)));
}

#[test]
fn counts_actual_body_bytes_across_chunks_and_requires_consent_before_storage() {
    let db = database();
    let mut input = signal();
    input["consent"] = json!(false);
    assert_eq!(send(&db, &release(), input.to_string().as_bytes(), FIRST), 400);
    let mut body = signal().to_string().into_bytes();
    body.resize(MAX_BYTES + 1, b' ');
    assert_eq!(send(&db, &release(), &body, FIRST), 413);
    assert_eq!(
        db.query_row("SELECT COUNT(*) FROM site_observations", [], |row| row.get::<_, u32>(0))
            .unwrap(),
        0
    );
    assert_eq!(send(&db, &release(), &body[..MAX_BYTES], LATER), 204);
}
