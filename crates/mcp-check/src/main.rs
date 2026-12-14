//! Connects to the site's MCP server with the official Rust MCP client (rmcp) and checks
//! every tool against `mcp/server.json` and the built content.
//!
//!     cargo run -p mcp-check -- http://localhost:8787/mcp [--contact]
//!
//! `--contact` also sends one real contact request. Use it against local development only.

use anyhow::{Context, Result, ensure};
use rmcp::ServiceExt;
use rmcp::model::{CallToolRequestParams, CallToolResult};
use rmcp::service::{Peer, RoleClient};
use rmcp::transport::StreamableHttpClientTransport;
use serde_json::{Value, json};

#[tokio::main]
async fn main() -> Result<()> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let url = args
        .iter()
        .find(|a| !a.starts_with("--"))
        .context("usage: mcp-check URL [--contact]")?
        .clone();
    let client =
        ().serve(StreamableHttpClientTransport::from_uri(url.clone()))
            .await
            .with_context(|| format!("connecting to {url}"))?;
    let info = client.peer_info().context("the server sent no initialize result")?;
    let server = info
        .server_info
        .as_ref()
        .context("the initialize result has no serverInfo")?;
    println!(
        "connected to {} {} over protocol {}",
        server.name, server.version, info.protocol_version
    );

    let listed: Vec<String> = client
        .list_all_tools()
        .await?
        .into_iter()
        .map(|t| t.name.to_string())
        .collect();
    let expected: Vec<String> = site_core::server_spec().tools.into_iter().map(|t| t.name).collect();
    ensure!(
        listed == expected,
        "tools/list returned {listed:?}, expected {expected:?}"
    );
    pass(&format!("tools/list matches mcp/server.json ({} tools)", listed.len()));

    let peer = client.peer().clone();
    let profile = ok(&peer, "get_profile", json!({})).await?;
    ensure!(
        profile["profile"]["name"] == "Mike Reese",
        "get_profile returned {profile}"
    );
    pass("get_profile");

    let resume = ok(&peer, "get_resume", json!({})).await?;
    ensure!(resume["basics"]["name"] == "Mike Reese", "get_resume returned {resume}");
    pass("get_resume");

    let work = ok(&peer, "list_work", json!({})).await?;
    let slugs: Vec<&str> = work["work"]
        .as_array()
        .context("list_work has no work")?
        .iter()
        .filter_map(|w| w["slug"].as_str())
        .collect();
    ensure!(!slugs.is_empty(), "list_work is empty");
    for slug in &slugs {
        let project = ok(&peer, "get_project", json!({"slug": slug})).await?;
        ensure!(
            project["markdown"].as_str().is_some_and(|m| m.contains("## Problem")),
            "{slug} has no Problem section"
        );
    }
    pass(&format!("list_work and get_project for all {} projects", slugs.len()));

    let experiments = ok(&peer, "list_experiments", json!({})).await?;
    let listed = experiments["groups"]
        .as_array()
        .context("list_experiments has no groups")?;
    ensure!(
        listed
            .iter()
            .any(|g| g["question"].as_str().is_some_and(|q| q.ends_with('?'))
                && g["experiments"]
                    .as_array()
                    .is_some_and(|e| e.iter().any(|e| e["id"] == "E022-E023"))),
        "E022-E023 is not listed under a question"
    );
    let e022 = ok(&peer, "get_experiment", json!({"id": "e022-e023"})).await?;
    ensure!(
        e022["markdown"].as_str().is_some_and(|m| m.contains("## Details")),
        "E022-E023 lacks its details"
    );
    pass("list_experiments and get_experiment");

    let study = ok(&peer, "list_self_study", json!({})).await?;
    let study_slugs: Vec<&str> = study["self_study"]
        .as_array()
        .context("list_self_study has no entries")?
        .iter()
        .filter_map(|s| s["slug"].as_str())
        .collect();
    ensure!(!study_slugs.is_empty(), "list_self_study is empty");
    for slug in &study_slugs {
        let entry = ok(&peer, "get_self_study", json!({"slug": slug})).await?;
        ensure!(
            entry["markdown"].as_str().is_some_and(|m| !m.is_empty()),
            "{slug} has empty markdown"
        );
    }
    pass(&format!(
        "list_self_study and get_self_study for all {} tracks",
        study_slugs.len()
    ));

    let found = ok(&peer, "search", json!({"query": "Bloom filter", "limit": 3})).await?;
    ensure!(
        found["results"][0]["id"] == "storefront-fitment-filter",
        "search ranked {} first",
        found["results"][0]["id"]
    );
    pass("search ranks the Bloom filter project first");

    let missing = call(&peer, "get_project", json!({"slug": "does-not-exist"})).await?;
    ensure!(
        missing.is_error == Some(true),
        "an unknown slug did not return a tool error"
    );
    let incomplete = call(&peer, "contact_me", json!({"company": "Example"})).await?;
    ensure!(
        incomplete.is_error == Some(true),
        "an incomplete contact request was accepted"
    );
    pass("unknown slugs and incomplete contact requests return tool errors");

    if args.iter().any(|a| a == "--contact") {
        let sent = ok(
            &peer,
            "contact_me",
            json!({
                "company": "mcp-check", "opportunity": "Local test", "reason": "Checks the contact path end to end",
                "confidence": 50, "confidence_rationale": "Test data", "contact_email": "check@example.com"
            }),
        )
        .await?;
        ensure!(
            sent["reference"].as_str().is_some_and(|r| r.len() == 16),
            "contact_me returned {sent}"
        );
        pass(&format!(
            "contact_me stored a request (reference {})",
            sent["reference"].as_str().unwrap()
        ));
    }

    client.cancel().await?;
    println!("all checks passed");
    Ok(())
}

async fn call(peer: &Peer<RoleClient>, name: &'static str, args: Value) -> Result<CallToolResult> {
    let params = CallToolRequestParams::new(name).with_arguments(args.as_object().cloned().unwrap_or_default());
    peer.call_tool(params).await.with_context(|| format!("calling {name}"))
}

/// Calls a tool that should succeed and returns its structured content.
async fn ok(peer: &Peer<RoleClient>, name: &'static str, args: Value) -> Result<Value> {
    let result = call(peer, name, args).await?;
    let text = result
        .content
        .first()
        .and_then(|c| c.as_text())
        .map(|t| t.text.clone())
        .unwrap_or_default();
    ensure!(result.is_error != Some(true), "{name} returned an error: {text}");
    result
        .structured_content
        .with_context(|| format!("{name} returned no structured content"))
}

fn pass(what: &str) {
    println!("  ok  {what}");
}
