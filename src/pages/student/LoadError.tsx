import { EmptyState } from '@/shared/components/ui/EmptyState';

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <EmptyState
        title="We couldn’t load this"
        text="Please check your connection and try again."
        icon="circle-alert"
      />
      <button type="button" className="btn btn-line btn-sm" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
