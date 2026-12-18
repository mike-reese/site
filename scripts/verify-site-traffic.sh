#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

scripts=$(cd -- "$(dirname -- "$0")" && pwd)
bin="$HOME/.local/bin"
scratch=/tmp/site-traffic-verify-$$
mkdir -- "$scratch"
trap 'find "$scratch" -depth -delete' EXIT
trap 'exit 1' HUP INT TERM
trap 'echo "Traffic verification failed at line $LINENO" >&2' ERR
cd "$scratch"

personal() {
    env -i HOME="$scratch" CG_DB_PATH="$scratch/life.db" CG_TIMEZONE=America/Los_Angeles \
        "$bin/lifeos" personal "$@"
}

pdf=/static/resume/Mike_Reese_Master_Resume.pdf
release() {
    local dist=$1 track=$2
    mkdir -p "$dist"/{data,static/resume} "$dist/tracks/$track"
    echo '{"basics":{"name":"Example"}}' > "$dist/resume.json"
    jq '{url:"https://mikereese.dev",profile:.basics,resume:.,experiment_groups:[]}' \
        "$dist/resume.json" > "$dist/data/site.json"
    printf '%s\n' '<urlset>' '<url><loc>https://mikereese.dev/</loc></url>' \
        "<url><loc>https://mikereese.dev/tracks/$track/</loc></url>" '</urlset>' > "$dist/sitemap.xml"
    echo '<body>Example</body>' | tee "$dist/index.html" > "$dist/tracks/$track/index.html"
    printf '%%PDF-1.4\n%% Synthetic release %s\n%%%%EOF\n' "$dist" > "$dist$pdf"
}

release a fde
release b devrel
first=$(sha256sum "a$pdf" | cut -d' ' -f1)
second=$(sha256sum "b$pdf" | cut -d' ' -f1)
start=2025-05-15T16:00:00Z
cutover=2025-05-15T17:00:00.123456789Z
end=2025-05-15T18:00:00Z
jq -nc --arg pdf "$pdf" --arg start "$start" --arg cutover "$cutover" --arg end "$end" '
    def hit($id; $time; $path): {
        RayID: ("abcdef012345678" + ($id|tostring)), EdgeStartTimestamp: $time,
        ClientRequestHost: "mikereese.dev", ClientRequestMethod: "GET", EdgeResponseStatus: 200,
        ClientRequestPath: $path,
        EdgeResponseContentType: (if $path == $pdf then "application/pdf" else "text/html; charset=utf-8" end)
    };
    hit(1; $start; "/tracks/fde/"),
    hit(2; $start; "/tracks/devrel/"),
    hit(3; "2025-05-15T17:00:00.123456788Z"; $pdf),
    hit(4; $cutover; $pdf),
    hit(5; $cutover; "/tracks/fde/"),
    (hit(6; $cutover; "/tracks/devrel/") | .ClientRequestHost = "www.mikereese.dev"),
    hit(7; $end; "/")
' > requests.ndjson

slice="$scripts/slice-site-traffic.sh"
"$slice" requests.ndjson "$start" "$cutover" a.ndjson
"$slice" requests.ndjson "$cutover" "$end" b.ndjson
jq -es --slurpfile job "$scripts/../docs/cloudflare-http-traffic.json" '
    $job[0] as $config |
    $config.dataset == "http_requests" and $config.enabled == false and
    $config.output_options.timestamp_format == "rfc3339ns" and
    length == 6 and all(.[]; keys == ($config.output_options.field_names | sort))
' a.ndjson b.ndjson > /dev/null

head -n 1 a.ndjson > valid.ndjson
jq -c '
    . + {ClientIP:"192.0.2.1"}, . + {ClientRequestUserAgent:"example"},
    . + {ClientRequestReferer:"example"}, . + {RequestHeaders:{}}, . + {ResponseHeaders:{}},
    . + {Cookies:{}}, . + {ClientRequestURI:"/?secret"}, . + {ClientRequestPath:"/?secret"},
    . + {ClientRequestMethod:"HEAD"}, . + {EdgeResponseStatus:206},
    . + {ClientRequestHost:"other.invalid"}, . + {EdgeResponseContentType:"text/htmlx"},
    . + {EdgeStartTimestamp:"2025-02-30T16:00:00Z"}
' valid.ndjson > invalid.ndjson
while IFS= read -r row; do
    { cat valid.ndjson; echo "$row"; } > mixed.ndjson
    if "$slice" mixed.ndjson "$start" "$end" rejected.ndjson 2> error.log; then
        echo "Accepted an invalid export" >&2
        exit 1
    fi
    [[ ! -e rejected.ndjson ]]
done < invalid.ndjson

verify_release() {
    local dist=$1 hash=$2
    local traffic=(import-traffic "$dist.ndjson" --resume-sha256 "$hash")
    "$bin/lifeos-site" manifest "$dist" | jq -e --arg hash "$hash" '.pdf_sha256 == $hash' > /dev/null
    personal import-catalog "$dist" --apply | jq -e '.applied and .catalog_changed' > /dev/null
    personal import-catalog "$dist" --apply |
        jq -e '.new_records == 0 and .catalog_changed == false' > /dev/null
    personal "${traffic[@]}" | jq -e '.applied == false and .new_records == 2' > /dev/null
    personal "${traffic[@]}" --apply | jq -e '
        .applied and .requests == 3 and .other_path == 1 and .page_views == 1
        and .resume_downloads == 1 and .new_records == 2
    ' > /dev/null
    personal "${traffic[@]}" --apply | jq -e '.new_records == 0 and .unchanged == 2' > /dev/null
    echo "Release $dist recorded one page and one PDF with SHA-256 $hash. Replay added zero rows."
}

verify_release a "$first"
verify_release b "$second"
if personal import-traffic b.ndjson --resume-sha256 "$first" --apply > /dev/null 2> error.log; then
    echo "Accepted a conflicting PDF version" >&2
    exit 1
fi

for query in "SELECT payload_json FROM raw_ingest" "SELECT payload FROM life_raw_item"; do
    sqlite3 -readonly life.db "$query WHERE source='personal_site'" | jq -es '
        length == 4 and all(.[];
            (.external_id | test("^http_[0-9a-f]{64}$")) and
            (keys == (["external_id","kind","occurred_at","path"] +
                if .kind == "resume_download" then ["resume_sha256"] else [] end)))
    ' > /dev/null
done
sqlite3 -readonly -json life.db "SELECT occurred_at, resume_sha256 FROM life_fct_site
    WHERE kind='resume_download' ORDER BY occurred_at" |
    jq -e --arg a "$first" --arg b "$second" --arg t "$cutover" '
        . == [{occurred_at:"2025-05-15T17:00:00.123456788Z",resume_sha256:$a},
              {occurred_at:$t,resume_sha256:$b}]
    ' > /dev/null

personal review --date 2025-05-15 | jq -e '
    .site.current | .page_views == 2 and .resume_downloads == 2
    and .resume_clicks == null and .contact_clicks == null
' > /dev/null
cat > clicks.ndjson <<EOF
{"external_id":"evt_1","occurred_at":"$cutover","kind":"resume_click","path":"/tracks/devrel/","resume_sha256":"$second"}
{"external_id":"evt_2","occurred_at":"$cutover","kind":"contact_click","path":"/tracks/devrel/"}
EOF
personal import-site clicks.ndjson --apply | jq -e '.new_records == 2' > /dev/null
personal import-site clicks.ndjson --apply | jq -e '.new_records == 0 and .unchanged == 2' > /dev/null
personal review --date 2025-05-15 | jq -e --arg a "$first" --arg b "$second" '
    .site | select(.catalog.pages == ["/","/tracks/devrel/"] and .comparable == false) |
    select(([.routes[] | select(.page_views == 1) | .path] | sort) == ["/tracks/devrel/","/tracks/fde/"]) |
    select(([.resume_versions[] | select(.resume_downloads == 1) | .resume_sha256] | sort) == ([$a,$b] | sort)) |
    .current | select(.page_views == 2 and .resume_downloads == 2
        and .resume_clicks == 1 and .contact_clicks == 1 and .visits == null and .covered_days == 0)
'
