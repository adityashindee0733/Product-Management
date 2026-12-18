export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-secondary">
      <div className="spinner-border text-primary mb-2" role="status">
        <span className="visually-hidden">{message}</span>
      </div>
      <span className="small">{message}</span>
    </div>
  );
}
