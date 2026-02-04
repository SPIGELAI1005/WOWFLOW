export function EmptyColumn({ message = "Drop here" }: { message?: string }) {
  return <div className="columnEmpty" role="status" aria-label={message}>{message}</div>;
}
