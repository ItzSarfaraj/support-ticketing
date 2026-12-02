export default function BulkReport({ report, onClose }) {
  return (
    <section className="panel mb-4">
      <div className="flex items-center justify-between gap-4">
        <h2>{report.title}</h2>
        <button className="btn btn-quiet btn-sm" onClick={onClose}>
          Dismiss
        </button>
      </div>

      <p className="mb-0 mt-1">
        {report.summary.succeeded} succeeded, {report.summary.refused} refused.
      </p>

      <ul className="mt-3 grid gap-1.5">
        {report.results.map((result) => (
          <li
            key={result.ticketId}
            className={
              'rounded px-3 py-1.5 ' +
              (result.status === 'success' ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger')
            }
          >
            <strong>#{result.ticketId}</strong> {result.status === 'success' ? 'Done' : result.reason}
          </li>
        ))}
      </ul>
    </section>
  );
}