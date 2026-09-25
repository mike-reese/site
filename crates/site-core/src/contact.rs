use serde::Serialize;
use serde_json::Value;

/// A contact request from a recruiter's agent. Arguments are validated against the
/// `contact_me` schema before this is built.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct ContactRequest {
    pub company: String,
    pub opportunity: String,
    pub reason: String,
    /// The calling model's confidence, 0-100, that Mike fits the opportunity.
    pub confidence: u8,
    pub confidence_rationale: Option<String>,
    pub contact_email: String,
    pub contact_name: Option<String>,
}

impl ContactRequest {
    pub fn from_args(args: &Value) -> Self {
        let text = |k: &str| args[k].as_str().map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
        Self {
            company: text("company").unwrap_or_default(),
            opportunity: text("opportunity").unwrap_or_default(),
            reason: text("reason").unwrap_or_default(),
            confidence: args["confidence"].as_f64().unwrap_or_default().clamp(0.0, 100.0) as u8,
            confidence_rationale: text("confidence_rationale"),
            contact_email: text("contact_email").unwrap_or_default(),
            contact_name: text("contact_name"),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum ContactError {
    /// Too many requests from one address in the last day.
    RateLimited,
    /// Storage is missing or failed. The message says what to fix.
    Unavailable(String),
}
