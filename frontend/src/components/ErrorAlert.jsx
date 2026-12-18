export default function ErrorAlert({ error, onClose }) {
  if (!error) return null;

  const message = typeof error === 'string' ? error : error.message;
  const validationErrors = typeof error === 'object' ? error.validationErrors : null;

  return (
    <div className="alert alert-danger alert-dismissible fade show shadow-sm" role="alert">
      <div className="d-flex align-items-start gap-2">
        <i className="bi bi-exclamation-triangle-fill mt-1 flex-shrink-0"></i>
        <div className="flex-grow-1">
          <div className="fw-semibold">{message}</div>
          {validationErrors && Object.keys(validationErrors).length > 0 && (
            <ul className="mb-0 mt-1 ps-3 small">
              {Object.entries(validationErrors).map(([field, msg]) => (
                <li key={field}>
                  <span className="fw-semibold text-capitalize">{field}:</span> {msg}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close"
          onClick={onClose}
        ></button>
      )}
    </div>
  );
}
