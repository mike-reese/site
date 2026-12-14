#!/usr/bin/env bash
set -euo pipefail

SPEC_DIR="/opt/local-ci-proof/spec"
cmd="${1:-verify-all}"
shift || true

run_tla() {
  echo "=== [1/2] TLA+ Formal State Machine Verification (LocalCi.tla · everystate) ==="
  tla_out="$("$SPEC_DIR/verify.sh" --check-broken 2>&1)"
  echo "$tla_out"
  if ! grep -q "1 pass, 17 caught, 0 expected-fail, 0 FAIL" <<<"$tla_out"; then
    echo "FAIL: expected '1 pass, 17 caught, 0 expected-fail, 0 FAIL' from everystate" >&2
    exit 1
  fi
}

run_receipt() {
  echo ""
  echo "=== [2/2] Ed25519 Signed Receipt Verification & 1-Byte Tamper Rejection ==="
  valid_out="$(receipt-check verify)"
  echo "valid receipt (exit 0):   $valid_out"
  if ! jq -e '.valid == true and .verdict == "VERIFIED"' >/dev/null <<<"$valid_out"; then
    echo "FAIL: valid Ed25519 receipt did not verify" >&2
    exit 1
  fi

  set +e
  tamper_out="$(receipt-check verify --tamper-byte 12)"
  tamper_rc=$?
  set -e
  echo "tampered receipt (exit $tamper_rc): $tamper_out"
  if (( tamper_rc == 0 )); then
    echo "FAIL: 1-byte tampered receipt exited 0 (expected non-zero rejection)" >&2
    exit 1
  fi
  if ! jq -e '.valid == false and .verdict == "REJECTED" and .tampered == true' >/dev/null <<<"$tamper_out"; then
    echo "FAIL: tampered receipt report did not mark REJECTED" >&2
    exit 1
  fi
}

case "$cmd" in
  verify-all)
    t0=$(date +%s)
    run_tla
    run_receipt
    elapsed=$(( $(date +%s) - t0 ))
    echo ""
    echo "PASS local-ci-proof: 11/11 TLA+ invariants (17/17 mutations caught) + Ed25519 receipt verified & 1-byte tamper rejected (${elapsed}s)"
    ;;
  verify-tla)
    run_tla
    ;;
  verify-receipt)
    run_receipt
    ;;
  receipt-check)
    exec receipt-check "$@"
    ;;
  -h|--help|help)
    cat <<'USAGE'
local-ci-proof — standalone TLA+ & Ed25519 verifier for Mike Reese's local-ci

Commands:
  verify-all      Run both the 17/17 everystate LocalCi.tla mutation suite and Ed25519 receipt tamper proof (default)
  verify-tla      Run only the everystate LocalCi.tla reference + 17/17 mutation suite
  verify-receipt  Run only the Ed25519 valid + 1-byte tamper rejection proof
  receipt-check   Invoke the underlying Ed25519 CLI directly (emit | verify ...)
USAGE
    ;;
  *)
    echo "unknown command: $cmd (try: verify-all, verify-tla, verify-receipt, receipt-check)" >&2
    exit 2
    ;;
esac
