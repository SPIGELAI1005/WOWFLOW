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
    <div
      style={{
        padding: 24,
        maxWidth: 600,
        margin: "40px auto",
        fontFamily: "system-ui, sans-serif",
        color: "#0d0d0f",
        background: "#fff",
        borderRadius: 12,
        boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
      }}
    >
      <h2 style={{ marginBottom: 8, fontSize: 20 }}>Something went wrong</h2>
      <p style={{ color: "#666", marginBottom: 16, fontSize: 14 }}>{error.message}</p>
      <button
        type="button"
        onClick={() => reset()}
        style={{
          padding: "8px 16px",
          background: "#0096d6",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          cursor: "pointer",
          fontSize: 14,
        }}
      >
        Try again
      </button>
    </div>
  );
}
