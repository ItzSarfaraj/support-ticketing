export default function Pagination({ page, totalPages, total, onChange }) {
  const lastPage = Math.max(totalPages, 1);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-muted">
      <span>
        {total} {total === 1 ? 'ticket' : 'tickets'}
      </span>
      <div className="flex items-center gap-3">
        <button className="btn btn-quiet btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <span>
          Page {page} of {lastPage}
        </span>
        <button className="btn btn-quiet btn-sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}