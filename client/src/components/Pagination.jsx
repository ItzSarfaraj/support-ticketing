export default function Pagination({ page, totalPages, total, onChange }) {
  const lastPage = Math.max(totalPages, 1);

  return (
    <div className="pagination">
      <span>
        {total} {total === 1 ? 'ticket' : 'tickets'}
      </span>
      <div>
        <button className="btn btn-quiet btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <span className="page-label">
          Page {page} of {lastPage}
        </span>
        <button className="btn btn-quiet btn-sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}