//! D1 is the outbox. A lease prevents the request handler and scheduled
//! retries from sending the same row at the same time.

use serde::Deserialize;
use worker::*;

#[derive(Deserialize)]
struct DueId {
    id: String,
}

#[derive(Deserialize)]
struct ContactEmail {
    id: String,
    company: String,
    opportunity: String,
    reason: String,
    confidence: u8,
    confidence_rationale: Option<String>,
    contact_email: String,
    contact_name: Option<String>,
    notification_attempts: u32,
}

/// Try a newly saved request. Errors are retained in D1 for the next cron run.
pub async fn deliver(env: &Env, id: &str) -> Result<()> {
    let db = env.d1("DB")?;
    let Some(contact) = claim(&db, id).await? else {
        return Ok(());
    };

    match send(env, &contact).await {
        Ok(message_id) => {
            db.prepare(
                "UPDATE contact_requests SET notification_status = 'accepted', \
                 notification_accepted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), \
                 notification_message_id = ?2, notification_lease_until = NULL, \
                 notification_last_error = NULL WHERE id = ?1 AND notification_status = 'sending'",
            )
            .bind(&[id.into(), message_id.as_str().into()])?
            .run()
            .await?;
            Ok(())
        }
        Err(error) => {
            let minutes = retry_minutes(contact.notification_attempts);
            let modifier = format!("+{minutes} minutes");
            let detail = error.to_string();
            let detail = detail.chars().take(500).collect::<String>();
            db.prepare(
                "UPDATE contact_requests SET notification_status = 'pending', \
                 notification_due_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?3), \
                 notification_lease_until = NULL, notification_last_error = ?2 \
                 WHERE id = ?1 AND notification_status = 'sending'",
            )
            .bind(&[id.into(), detail.as_str().into(), modifier.as_str().into()])?
            .run()
            .await?;
            Err(error)
        }
    }
}

/// Process a bounded batch each five minutes. Remaining rows stay in D1.
pub async fn retry_due(env: &Env) -> Result<()> {
    let db = env.d1("DB")?;
    let due = db
        .prepare(
            "SELECT id FROM contact_requests WHERE \
             (notification_status = 'pending' AND notification_due_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) \
             OR (notification_status = 'sending' AND notification_lease_until <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) \
             ORDER BY notification_due_at LIMIT 20",
        )
        .all()
        .await?
        .results::<DueId>()?;
    for row in due {
        if let Err(error) = deliver(env, &row.id).await {
            console_error!("contact notification {} failed: {error}", row.id);
        }
    }
    Ok(())
}

async fn claim(db: &D1Database, id: &str) -> Result<Option<ContactEmail>> {
    db.prepare(
        "UPDATE contact_requests SET notification_status = 'sending', \
         notification_attempts = notification_attempts + 1, \
         notification_lease_until = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+2 minutes') \
         WHERE id = ?1 AND ((notification_status = 'pending' \
         AND notification_due_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) \
         OR (notification_status = 'sending' \
         AND notification_lease_until <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))) \
         RETURNING id, company, opportunity, reason, confidence, confidence_rationale, \
         contact_email, contact_name, notification_attempts",
    )
    .bind(&[id.into()])?
    .first(None)
    .await
}

async fn send(env: &Env, contact: &ContactEmail) -> Result<String> {
    let from = env.secret("CONTACT_FROM")?.to_string();
    let to = env.var("CONTACT_TO")?.to_string();
    let subject = format!("Portfolio contact request {}", contact.id);
    let body = format!(
        "Reference: {}\nCompany: {}\nOpportunity: {}\nContact: {} <{}>\nAgent confidence: {}/100\n\nWhy the agent reached out:\n{}\n\nConfidence rationale:\n{}\n",
        contact.id,
        contact.company,
        contact.opportunity,
        contact.contact_name.as_deref().unwrap_or("(not supplied)"),
        contact.contact_email,
        contact.confidence,
        contact.reason,
        contact.confidence_rationale.as_deref().unwrap_or("(not supplied)"),
    );
    let message = SendEmailBuilder::builder(&from, &to, &subject)
        .reply_to(&contact.contact_email)
        .text(&body)
        .build();
    let result = env.send_email("EMAIL")?.send_with_builder(&message).await?;
    Ok(result.message_id())
}

fn retry_minutes(attempt: u32) -> u32 {
    match attempt {
        0 | 1 => 5,
        2 => 15,
        _ => 60,
    }
}

#[cfg(test)]
mod tests {
    use super::retry_minutes;

    #[test]
    fn retries_back_off_and_continue() {
        assert_eq!((retry_minutes(1), retry_minutes(2), retry_minutes(3)), (5, 15, 60));
        assert_eq!(retry_minutes(100), 60);
    }
}
