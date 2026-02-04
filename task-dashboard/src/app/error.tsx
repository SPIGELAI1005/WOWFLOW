"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container" style={{ padding: 24 }}>
      <h2 style={{ marginBottom: 8 }}>Something went wrong</h2>
      <p style={{ color: "var(--muted)", marginBottom: 16 }}>{error.message}</p>
      <button
        type="button"
        className="tab tabActive"
        onClick={() => reset()}
      >
        Try again
      </button>
    </div>
  );
}
