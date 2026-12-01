// Appends one row to the permanent timeline. Always call inside the same
// transaction as the change it describes.
async function recordEvent(db, { ticketId, type, actorId = null, oldValue = null, newValue = null, replyId = null }) {
  await db.query(
    `INSERT INTO ticket_events (ticket_id, type, actor_id, old_value, new_value, reply_id)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [ticketId, type, actorId, oldValue, newValue, replyId]
  );
}

module.exports = { recordEvent };