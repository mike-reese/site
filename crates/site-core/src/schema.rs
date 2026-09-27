//! Validates tool arguments against the subset of JSON Schema that `mcp/server.json` uses:
//! object, string, integer, required, additionalProperties: false, minLength, maxLength,
//! minimum, maximum and format: email.

use serde_json::Value;

pub fn validate(schema: &Value, args: &Value) -> Result<(), String> {
    let Some(obj) = args.as_object() else {
        return Err("arguments must be a JSON object".into());
    };
    let props = schema["properties"].as_object();
    if schema["additionalProperties"] == Value::Bool(false) {
        let allowed: Vec<&String> = props.map(|p| p.keys().collect()).unwrap_or_default();
        if let Some(extra) = obj.keys().find(|k| !allowed.contains(k)) {
            let names: Vec<&str> = allowed.iter().map(|s| s.as_str()).collect();
            return Err(format!("unknown argument `{extra}`; allowed: {}", list_or_none(&names)));
        }
    }
    for name in schema["required"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
    {
        if obj.get(name).is_none_or(Value::is_null) {
            return Err(format!("missing required argument `{name}`"));
        }
    }
    for (name, rule) in props.into_iter().flatten() {
        if let Some(value) = obj.get(name).filter(|v| !v.is_null()) {
            check(name, rule, value)?;
        }
    }
    Ok(())
}

fn check(name: &str, rule: &Value, value: &Value) -> Result<(), String> {
    match rule["type"].as_str() {
        Some("string") => {
            let Some(s) = value.as_str() else {
                return Err(format!("`{name}` must be a string"));
            };
            let len = s.trim().chars().count() as u64;
            if let Some(min) = rule["minLength"].as_u64().filter(|&m| len < m) {
                return Err(if min == 1 {
                    format!("`{name}` must not be empty")
                } else {
                    format!("`{name}` needs at least {min} characters")
                });
            }
            if let Some(max) = rule["maxLength"].as_u64().filter(|&m| len > m) {
                return Err(format!("`{name}` is longer than {max} characters"));
            }
            if rule["format"] == "email" && !looks_like_email(s.trim()) {
                return Err(format!("`{name}` must be an email address"));
            }
        }
        Some("integer") => {
            let Some(n) = value
                .as_i64()
                .or_else(|| value.as_f64().filter(|f| f.fract() == 0.0).map(|f| f as i64))
            else {
                return Err(format!("`{name}` must be a whole number"));
            };
            if let Some(min) = rule["minimum"].as_i64().filter(|&m| n < m) {
                return Err(format!("`{name}` must be at least {min}"));
            }
            if let Some(max) = rule["maximum"].as_i64().filter(|&m| n > m) {
                return Err(format!("`{name}` must be at most {max}"));
            }
        }
        _ => {}
    }
    Ok(())
}

fn looks_like_email(s: &str) -> bool {
    let Some((local, domain)) = s.split_once('@') else {
        return false;
    };
    !local.is_empty()
        && !domain.contains('@')
        && domain.contains('.')
        && !domain.starts_with('.')
        && !domain.ends_with('.')
        && !s.chars().any(|c| c.is_whitespace() || c.is_control())
}

fn list_or_none(names: &[&str]) -> String {
    if names.is_empty() {
        "none".into()
    } else {
        names.join(", ")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn contact_schema() -> Value {
        let spec = crate::server_spec();
        spec.tools
            .into_iter()
            .find(|t| t.name == "contact_me")
            .unwrap()
            .input_schema
    }

    fn valid() -> Value {
        json!({"company": "Hone", "opportunity": "Agent infrastructure engineer", "reason": "Long-running agents",
               "confidence": 82, "contact_email": "recruiter@example.com"})
    }

    #[test]
    fn accepts_a_complete_request() {
        assert_eq!(validate(&contact_schema(), &valid()), Ok(()));
    }

    #[test]
    fn rejects_control_characters_in_reply_address() {
        let mut request = valid();
        request["contact_email"] = "recruiter@example.com\u{0000}".into();
        assert_eq!(
            validate(&contact_schema(), &request),
            Err("`contact_email` must be an email address".into())
        );
    }

    #[test]
    fn rejects_missing_unknown_and_out_of_range_arguments() {
        let schema = contact_schema();
        let mut missing = valid();
        missing.as_object_mut().unwrap().remove("reason");
        assert_eq!(
            validate(&schema, &missing),
            Err("missing required argument `reason`".into())
        );

        let mut extra = valid();
        extra["salary"] = json!(1);
        assert!(
            validate(&schema, &extra)
                .unwrap_err()
                .starts_with("unknown argument `salary`")
        );

        let mut high = valid();
        high["confidence"] = json!(101);
        assert_eq!(validate(&schema, &high), Err("`confidence` must be at most 100".into()));

        let mut fraction = valid();
        fraction["confidence"] = json!(80.5);
        assert_eq!(
            validate(&schema, &fraction),
            Err("`confidence` must be a whole number".into())
        );

        let mut blank = valid();
        blank["company"] = json!("   ");
        assert_eq!(validate(&schema, &blank), Err("`company` must not be empty".into()));

        let mut email = valid();
        email["contact_email"] = json!("not an email");
        assert_eq!(
            validate(&schema, &email),
            Err("`contact_email` must be an email address".into())
        );
    }
}
