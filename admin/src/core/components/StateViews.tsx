interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function LoadingState({ label = 'Memuat data...' }: { label?: string }) {
  return <div className="state-box">{label}</div>;
}

export function EmptyState({ label }: { label: string }) {
  return <div className="state-box">{label}</div>;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="state-box state-error">
      <p>{message}</p>
      <button type="button" className="btn btn-outline" onClick={onRetry}>
        Coba Lagi
      </button>
    </div>
  );
}
