// The same permission rule as the queue, as a SQL piece:
// supervisors see everything, agents see tickets they are assigned to or collaborate on.
// The only placeholder it uses is $1, which holds the user's id.
function accessCondition(user) {
  if (user.role === 'supervisor') {
    return { sql: 'TRUE', values: [] };
  }

  return {
    sql:
      '(t.primary_assignee_id = $1 OR EXISTS ' +
      '(SELECT 1 FROM ticket_collaborators c WHERE c.ticket_id = t.id AND c.user_id = $1))',
    values: [user.id],
  };
}

module.exports = { accessCondition };