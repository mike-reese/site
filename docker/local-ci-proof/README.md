# local-ci-proof

One-command reproducible proof container for Mike Reese's `local-ci` formal verification and cryptographic deploy receipt pipeline.

## What `verify-all` proves

1. **Formal state-machine model checking (`everystate 0.4.1` on `LocalCi.tla`)**
   - Verifies all 11 safety invariants (`V01`–`V11`) across the coordinator lifecycle and bubblewrap sandbox state machines within strict state-space budgets.
   - Injects all 17 embedded fault mutations (`V-01a` through `V-11a`) and asserts every mutation is caught by its exact invariant (`1 pass, 17 caught, 0 expected-fail, 0 FAIL`).
2. **Cryptographic deploy receipt verification (`Ed25519` + `SHA-256`)**
   - Verifies a signed `local-ci` demo receipt using strict Ed25519 verification (`verify_strict`, exit `0`).
   - Flips 1 byte of the canonical payload and proves strict rejection with a non-zero exit code.

## Usage

Run the published image:

```sh
docker run --rm ghcr.io/mike-reese/local-ci-proof verify-all
```

Or build and run locally from this directory:

```sh
docker build -t local-ci-proof docker/local-ci-proof
docker run --rm local-ci-proof verify-all
```

Individual checks:

```sh
docker run --rm local-ci-proof verify-tla
docker run --rm local-ci-proof verify-receipt
docker run --rm local-ci-proof receipt-check emit
```
