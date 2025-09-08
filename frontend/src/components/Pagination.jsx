const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  // bikin range halaman (misal tampil 5 halaman saja)
  const getPageNumbers = () => {
    const delta = 2;
    const pages = [];
    for (
      let i = Math.max(1, currentPage - delta);
      i <= Math.min(totalPages, currentPage + delta);
      i++
    ) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="join flex justify-center mt-4">
      {/* First */}
      <button
        className="join-item btn"
        onClick={() => onPageChange(1)}
        disabled={currentPage === 1}
      >
        « First
      </button>

      {/* Prev */}
      <button
        className="join-item btn"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        ‹ Prev
      </button>

      {/* Dynamic pages */}
      {getPageNumbers().map((page) => (
        <button
          key={page}
          className={`join-item btn ${
            currentPage === page ? "btn-active" : ""
          }`}
          onClick={() => onPageChange(page)}
        >
          {page}
        </button>
      ))}

      {/* Next */}
      <button
        className="join-item btn"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        Next ›
      </button>

      {/* Last */}
      <button
        className="join-item btn"
        onClick={() => onPageChange(totalPages)}
        disabled={currentPage === totalPages}
      >
        Last »
      </button>
    </div>
  );
};

export default Pagination;
