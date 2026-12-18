#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ $# != 4 || $1 -ef $4 ]]; then
    echo "Usage: $0 INPUT.ndjson START_UTC END_UTC OUTPUT.ndjson" >&2
    exit 2
fi

tmp=$(mktemp -- "$4.tmp.XXXXXXXX")
trap 'if [[ -f $tmp ]]; then unlink -- "$tmp"; fi' EXIT
trap 'exit 1' HUP INT TERM

jq -ncR --arg start "$2" --arg end "$3" '
    # Compare fixed-width UTC strings without rounding the fractional seconds.
    def instant:
        (.[:19] + "Z") as $sec |
        if test("\\A[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\\.[0-9]{1,9})?Z\\z")
           and ($sec | fromdateiso8601 | todateiso8601) == $sec
        then .[:19] + "." + ((.[20:-1] + "000000000")[:9])
        else error("Expected a UTC timestamp ending in Z")
        end;

    def allowed:
        keys == ["ClientRequestHost", "ClientRequestMethod", "ClientRequestPath",
                 "EdgeResponseContentType", "EdgeResponseStatus", "EdgeStartTimestamp", "RayID"]
        and (.RayID | test("\\A[0-9a-fA-F]{16,32}\\z"))
        and (.ClientRequestHost == "mikereese.dev" or .ClientRequestHost == "www.mikereese.dev")
        and .ClientRequestMethod == "GET" and .EdgeResponseStatus == 200
        and (.ClientRequestPath | test("\\A/[A-Za-z0-9/._~-]{0,511}\\z"))
        and (.EdgeResponseContentType | test("\\A(text/html|application/pdf)(;[^\\r\\n]*)?\\z"));

    ($start | instant) as $lo | ($end | instant) as $hi |
    if $lo >= $hi then error("Expected START_UTC before END_UTC") else . end |
    inputs |
    try (
        if utf8bytelength > 65536 then error("oversize") else fromjson end |
        if allowed then . else error("unexpected fields or values") end |
        (.EdgeStartTimestamp | instant) as $t |
        select($lo <= $t and $t < $hi)
    ) catch error("Invalid HTTP export at line \(input_line_number)")
' < "$1" > "$tmp"
mv -T -- "$tmp" "$4"
