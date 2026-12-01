const { SLA_TARGET_SECONDS, AT_RISK_FRACTION } = require('./constants');

// Works out where a ticket stands against its target response time.
// state: 'ok' | 'at_risk' | 'breaching' | 'paused' | 'stopped'
function getSlaInfo(ticket) {
  const target = SLA_TARGET_SECONDS[ticket.priority];
  const running = ticket.sla_running_since !== null;

  let elapsed = ticket.sla_elapsed_seconds;
  if (running) {
    const since = new Date(ticket.sla_running_since).getTime();
    elapsed = elapsed + Math.floor((Date.now() - since) / 1000);
  }

  let state = 'stopped';
  if (running) {
    if (elapsed >= target) {
      state = 'breaching';
    } else if (elapsed >= target * AT_RISK_FRACTION) {
      state = 'at_risk';
    } else {
      state = 'ok';
    }
  } else if (ticket.status === 'pending') {
    state = 'paused';
  }

  return {
    targetSeconds: target,
    elapsedSeconds: elapsed,
    remainingSeconds: target - elapsed,
    state: state,
  };
}

// SQL that gives the target seconds for a ticket, built from constants.js.
// Everything in it comes from our own constants, never from a user.
function targetSecondsSql(alias) {
  let sql = 'CASE ' + alias + '.priority';
  for (const priority of Object.keys(SLA_TARGET_SECONDS)) {
    sql = sql + " WHEN '" + priority + "' THEN " + SLA_TARGET_SECONDS[priority];
  }
  return sql + ' END';
}

// SQL that gives the seconds used so far: banked time plus the running part
function elapsedSecondsSql(alias) {
  return (
    '(' + alias + '.sla_elapsed_seconds + COALESCE(EXTRACT(EPOCH FROM (now() - ' +
    alias + '.sla_running_since)), 0))'
  );
}

module.exports = { getSlaInfo, targetSecondsSql, elapsedSecondsSql };