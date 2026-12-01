export default function BulkReport({ report, onClose }) {
  return (
    <section className="panel bulk-report">
      <div className="bulk-report-head">
        <h2>{report.title}</h2>
        <button className="btn btn-quiet btn-sm" onClick={onClose}>
          Dismiss
        </button>
      </div>

      <p>
        {report.summary.succeeded} succeeded, {report.summary.refused} refused.
      </p>

      <ul>
        {report.results.map((result) => (
          <li key={result.ticketId} className={result.status === 'success' ? 'ok' : 'refused'}>
            <strong>#{result.ticketId}</strong> {result.status === 'success' ? 'Done' : result.reason}
          </li>
        ))}
      </ul>
    </section>
  );
}