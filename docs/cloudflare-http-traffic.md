# Count page and résumé requests on mikereese.dev

Use the zone's HTTP Requests dataset. Cloudflare serves static files directly, so counting Worker calls to `/mcp` misses page traffic. This workflow needs no browser script, cookie or visitor ID.

## Rehearse locally

Run [`scripts/verify-site-traffic.sh`](../scripts/verify-site-traffic.sh) from the repository root with Bash, GNU coreutils, jq, SQLite and both `lifeos` and `lifeos-site` in `~/.local/bin`. The script gives LifeOS a private home and `CG_DB_PATH=/tmp/site-traffic-verify-$$/life.db`. It removes the directory on exit and never connects to Cloudflare.

Each synthetic release gets three requests. One matches a page, one matches only the other release's catalog and one requests the résumé. The PDF requests fall one nanosecond apart across the release boundary. Expect two page views and two downloads, one per PDF hash. Replaying each file adds zero rows. The script checks both archives and verifies that LifeOS rejects a conflicting hash. Adding one résumé click and one contact click leaves the HTTP counts unchanged.

## Configure the export

The [Logpush template](cloudflare-http-traffic.json) is disabled and has no destination or credentials. Use the `mikereese.dev` zone, dataset `http_requests`, sample rate `1`, NDJSON and `rfc3339ns`. Select only these [HTTP request fields](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/zone/http_requests/).

| Field | Value |
|---|---|
| `RayID` | Request ID, 16 to 32 hexadecimal digits |
| `EdgeStartTimestamp` | UTC request time with nanosecond precision |
| `ClientRequestHost` | `mikereese.dev` or `www.mikereese.dev` |
| `ClientRequestMethod` | `GET` |
| `EdgeResponseStatus` | Numeric `200` |
| `ClientRequestPath` | Path only, without a query string |
| `EdgeResponseContentType` | `text/html` or `application/pdf`, with optional parameters such as `; charset=utf-8` |

Omit IP addresses, user agents, referrers, request and response headers, cookies and query strings at the source. Leave custom fields off. Never select `ClientRequestURI`. Paths themselves can contain sensitive text, so keep exports private and outside Git.

Cloudflare's [API](https://developers.cloudflare.com/logs/logpush/logpush-job/api-configuration/) expects the [filter](https://developers.cloudflare.com/logs/logpush/logpush-job/filters/) as a JSON string. Render it locally with `jq '.filter |= tojson' docs/cloudflare-http-traffic.json`. This command sends nothing.

Check `GET /zones/{zone_id}/logpush/jobs` for an existing job with the same dataset and private destination. Reuse its ID and change only differing settings. Send the full [output_options](https://developers.cloudflare.com/logs/logpush/logpush-job/log-output-options/) on updates.

For a new job, supply the verified private `destination_conf` and any required `ownership_challenge` outside the checkout. Create it disabled with `POST /zones/{zone_id}/logpush/jobs`. Check the saved filter and seven fields before enabling delivery. LifeOS needs no Cloudflare credentials.

## Split the export by release

Keep the deployed `dist` for each release, including `data/site.json`, `resume.json`, `sitemap.xml`, referenced experiment files and the PDF. Download completed objects from the private destination. One file can span releases, so split by `EdgeStartTimestamp`. Replace the example times with the verified UTC interval and deployment time.

```sh
set -eu
umask 077
work=$(mktemp -d /tmp/site-traffic.XXXXXXXX)
gzip -dc /private/requests.ndjson.gz > "$work/requests.ndjson"
start=2025-05-15T16:00:00Z
cutover=2025-05-15T17:00:00.123456789Z
end=2025-05-15T18:00:00Z
scripts/slice-site-traffic.sh "$work/requests.ndjson" "$start" "$cutover" "$work/a.ndjson"
scripts/slice-site-traffic.sh "$work/requests.ndjson" "$cutover" "$end" "$work/b.ndjson"
```

The [splitter](../scripts/slice-site-traffic.sh) includes the start and excludes the end. A request at the cutover belongs to B. LifeOS ignores extra HTTP fields and can strip queries. The splitter rejects both and replaces the output only after every line passes. Stop on any error.

Skip empty files. Keep each line within 64 KiB and each uncompressed import within 32 MiB. For larger slices use `split -C 32M "$work/a.ndjson" "$work/a.part."` in a fresh directory and import each part under the same catalog.

## Import one release at a time

These commands target the configured personal ledger. Start with the oldest release. Preview the catalog, then apply it to activate its page list before previewing traffic. Only supply a PDF hash if you verified the same bytes throughout the slice. If the PDF version is uncertain, omit `--resume-sha256` on both preview and apply. If the page list is uncertain, set those requests aside until you can match the release.

```sh
dist=/private/releases/a/dist
requests="$work/a.ndjson"
lifeos personal import-catalog "$dist"
lifeos personal import-catalog "$dist" --apply
sha=$(sha256sum "$dist/static/resume/Mike_Reese_Master_Resume.pdf")
sha=${sha%% *}
lifeos personal import-traffic "$requests" --resume-sha256 "$sha"
```

The hash must match `pdf_sha256` in `lifeos-site manifest "$dist"`. The catalog's résumé digest describes `resume.json`.

Check `other_host`, `excluded_response`, `other_path`, `page_views`, `resume_downloads` and `new_records`. Only catalog HTML and the exact path `/static/resume/Mike_Reese_Master_Resume.pdf` with the PDF media type count. After checking the preview, apply the same file and digest.

```sh
lifeos personal import-traffic "$requests" --resume-sha256 "$sha" --apply
lifeos personal review --date 2025-05-15
```

Repeat with B's `dist`, `b.ndjson` and its own digest. Use the local week ending date for review. Finish with the current catalog active. Reapplying a previous catalog changes the active page list even when it adds no files.

After an interruption, activate the matching catalog and replay the same slice. LifeOS hashes the host, Ray ID and UTC instant to identify requests. Exact replays report zero `new_records`. A changed path or PDF version for an existing event rejects the whole file.

## Keep clicks separate

When HTTP supplies page views and downloads, export only opted-in `resume_click` and `contact_click` events from the browser. Use stable event IDs. Check the file before preview and apply.

```sh
clicks="$work/clicks.ndjson"
jq -es 'length > 0 and all(.[]; .kind == "resume_click" or .kind == "contact_click")' "$clicks" &&
    lifeos personal import-site "$clicks"
```

After a successful preview, repeat the check and append `--apply` to the import command. LifeOS cannot match a browser page view to an HTTP request. Choose one page source per period.

Crawlers count, and opening the PDF can produce a full response. Redirects, partial responses and HTTP 304 responses do not count. Leave visits and complete coverage unknown. A missing observation does not establish zero activity.
