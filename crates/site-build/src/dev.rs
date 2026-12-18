//! `site-build dev`: builds with localhost links, runs the Worker locally with `wrangler dev`,
//! and rebuilds whenever a file under content/, templates/, static/, demos/, data/ or mcp/ changes.

use std::path::Path;
use std::process::{Command, Stdio};
use std::sync::mpsc::{RecvTimeoutError, channel};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use anyhow::{Context, Result, bail};
use notify::{EventKind, RecursiveMode, Watcher};

use crate::{Options, build};

const WATCHED: [&str; 6] = ["content", "templates", "static", "demos", "data", "mcp"];

pub fn run(root: &Path, port: u16) -> Result<()> {
    let url = format!("http://localhost:{port}");
    let out = root.join("dist-dev");
    let options = Options {
        release: false,
        url: Some(url.clone()),
        noindex: true,
    };
    // Watch before the first build: a save made while the build, the migrations or wrangler
    // start up is queued and rebuilt, not lost.
    let (tx, rx) = channel();
    let mut watcher = notify::recommended_watcher(tx)?;
    for dir in WATCHED {
        watcher.watch(&root.join(dir), RecursiveMode::Recursive)?;
    }
    println!("{}", build(root, &out, &options)?);

    let worker = root.join("crates/site-worker");
    let dev_vars = worker.join(".dev.vars");
    if !dev_vars.exists() {
        let salt = SystemTime::now().duration_since(UNIX_EPOCH)?.as_nanos();
        std::fs::write(&dev_vars, format!("CONTACT_SALT=local-{salt}\n"))?;
        println!("wrote crates/site-worker/.dev.vars with a local-only CONTACT_SALT");
    }
    let migrated = Command::new("npx")
        .args(["wrangler", "d1", "migrations", "apply", "DB", "--local"])
        .current_dir(&worker)
        .env("CI", "true")
        .stdout(Stdio::null())
        .status()
        .context("running npx; is Node installed and `npm install` done?")?;
    if !migrated.success() {
        bail!("applying the D1 migrations to the local database failed");
    }

    let mut server = Command::new("npx")
        .args([
            "wrangler",
            "dev",
            "--port",
            &port.to_string(),
            "--ip",
            "127.0.0.1",
            "--assets",
        ])
        .arg(out.canonicalize()?)
        .env(
            "SITE_RELEASE_FILE",
            crate::release::manifest_path(&out)?.canonicalize()?,
        )
        .current_dir(&worker)
        .spawn()
        .context("starting wrangler dev")?;

    println!("serving {url}; rebuilding on changes to {}/", WATCHED.join("/, "));

    loop {
        match rx.recv_timeout(Duration::from_millis(500)) {
            Ok(Ok(event))
                if matches!(
                    event.kind,
                    EventKind::Create(_) | EventKind::Modify(_) | EventKind::Remove(_)
                ) =>
            {
                // Editors save in bursts; let the burst finish, then build once.
                let mut paths = event.paths;
                while let Ok(Ok(more)) = rx.recv_timeout(Duration::from_millis(150)) {
                    paths.extend(more.paths);
                }
                if paths.iter().any(|p| p.starts_with(root.join("mcp"))) {
                    println!(
                        "mcp/server.json is compiled into the build tool; restart `npm run dev` to update the tool docs"
                    );
                }
                match build(root, &out, &options) {
                    Ok(report) => println!("rebuilt: {report}"),
                    Err(e) => eprintln!("build failed: {e:#}"),
                }
            }
            Ok(Ok(_)) => {}
            Ok(Err(e)) => eprintln!("watch error: {e}"),
            Err(RecvTimeoutError::Timeout) => {
                if let Some(status) = server.try_wait()? {
                    bail!("wrangler dev stopped ({status})");
                }
            }
            Err(RecvTimeoutError::Disconnected) => bail!("the file watcher stopped"),
        }
    }
}
