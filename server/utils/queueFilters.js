const HttpError = require('./httpError');
const { PRIORITIES, CATEGORIES } = require('./constants');
const { ALLOWED_MOVES } = require('./lifecycle');

const STATUSES = Object.keys(ALLOWED_MOVES);

// Sort priority by importance, not alphabetically
const PRIORITY_RANK =
  "CASE t.priority WHEN 'urgent' THEN 4 WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END";

// Only these sort options are allowed. User text never goes into the SQL.
const SORT_OPTIONS = {
  created_at: 't.created_at',
  updated_at: 't.updated_at',
  priority: PRIORITY_RANK,
};

// Turns the URL query (?search=...&status=...) into SQL pieces.
function buildQueueQuery(query, user) {
  const conditions = [];
  const values = [];

  // Saves a value and returns its placeholder, for example "$3"
  function addValue(value) {
    values.push(value);
    return '$' + values.length;
  }

  // Archived tickets are hidden unless asked for
  if (query.archived === 'true') {
    conditions.push('t.archived_at IS NOT NULL');
  } else {
    conditions.push('t.archived_at IS NULL');
  }

  // Agents only see their own tickets. Anyone can ask for "mine".
  if (user.role === 'agent' || query.mine === 'true') {
    const me = addValue(user.id);
    conditions.push(
      '(t.primary_assignee_id = ' + me +
      ' OR EXISTS (SELECT 1 FROM ticket_collaborators c WHERE c.ticket_id = t.id AND c.user_id = ' + me + '))'
    );
  }

  // Text search over subject and description
  if (query.search) {
    const text = String(query.search).trim();
    if (text !== '') {
      // escape the characters that have a special meaning inside LIKE
      const safeText = text.replace(/[\\%_]/g, '\\$&');
      const p = addValue('%' + safeText + '%');
      conditions.push('(t.subject ILIKE ' + p + ' OR t.description ILIKE ' + p + ')');
    }
  }

  if (query.status) {
    if (STATUSES.includes(query.status) === false) {
      throw new HttpError(400, 'status must be one of: ' + STATUSES.join(', ') + '.');
    }
    conditions.push('t.status = ' + addValue(query.status));
  }

  if (query.priority) {
    if (PRIORITIES.includes(query.priority) === false) {
      throw new HttpError(400, 'priority must be one of: ' + PRIORITIES.join(', ') + '.');
    }
    conditions.push('t.priority = ' + addValue(query.priority));
  }

  if (query.category) {
    if (CATEGORIES.includes(query.category) === false) {
      throw new HttpError(400, 'category must be one of: ' + CATEGORIES.join(', ') + '.');
    }
    conditions.push('t.category = ' + addValue(query.category));
  }

  if (query.assignee === 'unassigned') {
    conditions.push('t.primary_assignee_id IS NULL');
  } else if (query.assignee) {
    const assigneeId = Number(query.assignee);
    if (Number.isInteger(assigneeId) === false) {
      throw new HttpError(400, 'assignee must be a user id or "unassigned".');
    }
    conditions.push('t.primary_assignee_id = ' + addValue(assigneeId));
  }

  // Sorting
  const sortKey = query.sort || 'created_at';
  if (Object.keys(SORT_OPTIONS).includes(sortKey) === false) {
    throw new HttpError(400, 'sort must be one of: ' + Object.keys(SORT_OPTIONS).join(', ') + '.');
  }
  const direction = query.order === 'asc' ? 'ASC' : 'DESC';
  // t.id as the last tie-breaker keeps pages stable
  const orderSql = 'ORDER BY ' + SORT_OPTIONS[sortKey] + ' ' + direction + ', t.id DESC';

  // Pagination
  let page = parseInt(query.page, 10);
  if (!(page >= 1)) page = 1;
  let pageSize = parseInt(query.pageSize, 10);
  if (!(pageSize >= 1)) pageSize = 20;
  if (pageSize > 100) pageSize = 100;

  return {
    whereSql: 'WHERE ' + conditions.join(' AND '),
    values: values,
    orderSql: orderSql,
    page: page,
    pageSize: pageSize,
  };
}

module.exports = { buildQueueQuery };