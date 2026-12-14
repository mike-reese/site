# syntax=docker/dockerfile:1

FROM rust:1.88-slim-bookworm AS builder

RUN cargo install --locked everystate --version 0.4.1

WORKDIR /src/receipt-check
COPY receipt-check/Cargo.toml ./Cargo.toml
COPY receipt-check/src ./src
RUN cargo build --release --offline 2>/dev/null || cargo build --release

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends bash ca-certificates jq \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /usr/local/cargo/bin/everystate /usr/local/bin/everystate
COPY --from=builder /src/receipt-check/target/release/receipt-check /usr/local/bin/receipt-check
COPY spec/LocalCi.tla spec/LocalCi.cfg spec/verify.sh /opt/local-ci-proof/spec/
COPY entrypoint.sh /usr/local/bin/local-ci-proof

RUN chmod +x /opt/local-ci-proof/spec/verify.sh /usr/local/bin/local-ci-proof

ENTRYPOINT ["/usr/local/bin/local-ci-proof"]
CMD ["verify-all"]
