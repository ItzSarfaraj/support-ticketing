// Turns one value into a safe CSV cell
function escapeCell(value) {
  if (value === null || value === undefined) {
    return '';
  }

  let text = value instanceof Date ? value.toISOString() : String(value);

  // CSV injection: Excel treats a cell starting with these as a formula
  const first = text.charAt(0);
  if (first === '=' || first === '+' || first === '-' || first === '@' || first === '\t' || first === '\r') {
    text = "'" + text;
  }

  // Wrap in quotes if the text has a comma, quote or line break
  if (text.includes('"') || text.includes(',') || text.includes('\n') || text.includes('\r')) {
    text = '"' + text.replace(/"/g, '""') + '"';
  }

  return text;
}

// columns looks like [{ header: 'Id', key: 'id' }, ...]
function toCsv(rows, columns) {
  const lines = [];

  const headerCells = [];
  for (const column of columns) {
    headerCells.push(escapeCell(column.header));
  }
  lines.push(headerCells.join(','));

  for (const row of rows) {
    const cells = [];
    for (const column of columns) {
      cells.push(escapeCell(row[column.key]));
    }
    lines.push(cells.join(','));
  }

  // The first character helps Excel read accents and other languages correctly
  return '\uFEFF' + lines.join('\r\n');
}

module.exports = { toCsv };