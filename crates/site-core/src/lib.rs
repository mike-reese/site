//! Shared by the site build (native) and the MCP server (WebAssembly on Cloudflare Workers).
//!
//! The build writes `data/site.json` from these types and the server reads it back into
//! the same types, so the two cannot drift apart.

pub mod contact;
pub mod ed25519;
pub mod mcp;
pub mod model;
pub mod observe;
pub mod proof;
pub mod schema;
pub mod search;

pub use model::*;

/// The MCP server's name, instructions and tool schemas. The server lists these tools,
/// validates arguments against them, and the build documents them in `llms.txt`.
pub const SERVER_JSON: &str = include_str!("../../../mcp/server.json");

pub fn server_spec() -> ServerSpec {
    serde_json::from_str(SERVER_JSON).expect("mcp/server.json is valid")
}
