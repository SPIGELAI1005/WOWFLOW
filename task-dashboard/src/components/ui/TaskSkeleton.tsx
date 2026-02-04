export function TaskSkeleton() {
  return (
    <div className="skeleton skeletonTask" role="status" aria-label="Loading task">
      <span className="visually-hidden">Loading…</span>
    </div>
  );
}
