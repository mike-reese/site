use futures_util::{Stream, StreamExt};
use sha2::{Digest, Sha256};
use site_core::observe::{MAX_BYTES, Release};
use worker::{Env, Error, Method, Request, Response, Result, Url, js_sys};

pub async fn handle(req: Request, env: &Env) -> Result<Response> {
    let status = post(req, env).await.unwrap_or(503);
    let mut response = Response::empty()?.with_status(status);
    response.headers_mut().set("Cache-Control", "no-store")?;
    if status == 405 {
        response.headers_mut().set("Allow", "POST")?;
    }
    Ok(response)
}

fn rejection(method: Method, url: &Url, header: impl Fn(&str) -> Result<Option<String>>) -> Result<Option<u16>> {
    if method != Method::Post {
        return Ok(Some(405));
    }
    let origin = url.origin().ascii_serialization();
    if !matches!(origin.as_str(), "https://mikereese.dev" | "https://www.mikereese.dev")
        || url.query().is_some()
        || header("Host")?.as_deref() != url.host_str()
        || header("Origin")?.as_deref() != Some(&origin)
        || header("Sec-Fetch-Site")?.as_deref() != Some("same-origin")
        || header("X-LifeOS-Site")?.as_deref() != Some("1")
        || header("Content-Type")?.as_deref() != Some("application/json")
        || header("Cookie")?.is_some()
        || header("Authorization")?.is_some()
    {
        return Ok(Some(403));
    }
    if let Some(length) = header("Content-Length")? {
        match length.parse::<usize>() {
            Ok(n) if n > MAX_BYTES => return Ok(Some(413)),
            Err(_) => return Ok(Some(400)),
            _ => {}
        }
    }
    Ok(None)
}

async fn post(mut req: Request, env: &Env) -> Result<u16> {
    let headers = req.headers();
    if let Some(status) = rejection(req.method(), &req.url()?, |key| headers.get(key))? {
        return Ok(status);
    }
    let mut namespace = [0; 32];
    hex::decode_to_slice(env.secret("OBSERVE_NAMESPACE")?.to_string(), &mut namespace)
        .map_err(|_| Error::BadEncoding)?;
    let key = Sha256::new()
        .chain_update(namespace)
        .chain_update(b"rate")
        .chain_update(headers.get("CF-Connecting-IP")?.unwrap_or_default())
        .finalize();
    if !env
        .rate_limiter("OBSERVE_LIMIT")?
        .limit(format!("{key:x}"))
        .await?
        .success
    {
        return Ok(429);
    }
    let release: Release = serde_json::from_str(option_env!("SITE_RELEASE").ok_or(Error::BadEncoding)?)?;
    let Ok(body) = req.stream() else {
        return Ok(400);
    };
    let now = js_sys::Date::new_0().to_iso_string().into();
    record(body, &release, &namespace, now, async |sql, row| {
        env.d1("DB")?
            .prepare(sql)
            .bind(&[row.into()])?
            .first(Some("external_id"))
            .await
    })
    .await
}

async fn record(
    mut chunks: impl Stream<Item = Result<Vec<u8>>> + Unpin,
    release: &Release,
    namespace: &[u8; 32],
    now: String,
    insert: impl AsyncFnOnce(&str, String) -> Result<Option<String>>,
) -> Result<u16> {
    let mut body = Vec::new();
    while let Some(chunk) = chunks.next().await {
        let Ok(chunk) = chunk else {
            return Ok(400);
        };
        if chunk.len() > MAX_BYTES - body.len() {
            return Ok(413);
        }
        body.extend_from_slice(&chunk);
    }
    let Some(event) = release.observe(&body, namespace, now) else {
        return Ok(400);
    };
    let receipt = insert(include_str!("observe.sql"), serde_json::to_string(&event)?).await?;
    Ok(if receipt.is_some() { 204 } else { 409 })
}

#[cfg(test)]
mod tests;
