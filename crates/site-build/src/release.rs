use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::{Path, PathBuf};

use anyhow::{Context, Result, ensure};
use sha2::{Digest, Sha256};
use site_core::observe::{PDF, Release};
use walkdir::WalkDir;

pub fn manifest_path(out: &Path) -> Result<PathBuf> {
    let name = out
        .file_name()
        .and_then(|s| s.to_str())
        .context("Expected a named output directory")?;
    Ok(out.with_file_name(".wrangler").join(format!("{name}.release.json")))
}

pub fn write(out: &Path, base: &str, sitemap: &[String]) -> Result<PathBuf> {
    let mut files = BTreeMap::new();
    for entry in WalkDir::new(out).min_depth(1) {
        let entry = entry?;
        let path = entry
            .path()
            .strip_prefix(out)?
            .to_str()
            .context("Expected a UTF-8 asset path")?;
        ensure!(
            !entry.file_name().as_encoded_bytes().starts_with(b".") && path.len() < 1024,
            "Invalid public asset path {path}"
        );
        if !entry.file_type().is_dir() {
            ensure!(entry.file_type().is_file(), "Expected a regular file at {path}");
            files.insert(format!("/{path}"), entry.into_path());
        }
    }
    let mut pages = BTreeSet::new();
    for url in sitemap {
        let route = url.strip_prefix(base).context("Unexpected sitemap origin")?;
        ensure!(
            route.starts_with('/')
                && route.ends_with('/')
                && route.len() <= 512
                && !route.contains("//")
                && route.bytes().all(|b| b.is_ascii_alphanumeric() || b"/_-".contains(&b))
                && files.contains_key(&format!("{route}index.html"))
                && pages.insert(route.to_owned()),
            "Invalid or repeated sitemap page {url}"
        );
    }
    let mut digest = Sha256::new();
    let mut pdf_sha256 = None;
    let mut budget = 64 * 1024 * 1024usize;
    for (path, file) in files {
        let bytes = fs::read(file)?;
        budget = budget.checked_sub(bytes.len()).context("Release exceeds 64 MiB")?;
        digest.update((path.len() as u64).to_be_bytes());
        digest.update(&path);
        digest.update((bytes.len() as u64).to_be_bytes());
        digest.update(&bytes);
        if path == PDF {
            ensure!(bytes.starts_with(b"%PDF-"), "Invalid résumé PDF");
            pdf_sha256 = Some(format!("{:x}", Sha256::digest(&bytes)));
        }
    }
    let release = Release {
        digest: format!("{:x}", digest.finalize()),
        pages,
        pdf_sha256: pdf_sha256.context("Missing résumé PDF")?,
    };
    let path = manifest_path(out)?;
    fs::create_dir_all(path.parent().unwrap())?;
    fs::write(&path, serde_json::to_string_pretty(&release)? + "\n")?;
    Ok(path)
}
