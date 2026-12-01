module.exports = {
  PRIORITIES: ['low', 'medium', 'high', 'urgent'],
  CATEGORIES: ['bug', 'billing', 'how-to', 'other'],

  // Target response time per priority, in seconds
  SLA_TARGET_SECONDS: {
    urgent: 1 * 60 * 60,
    high: 4 * 60 * 60,
    medium: 8 * 60 * 60,
    low: 24 * 60 * 60,
  },

  // "At risk" once 80% of the target has been used
  AT_RISK_FRACTION: 0.8,

  // A closed ticket can be reopened for this many days
  REOPEN_WINDOW_DAYS: 7,
};